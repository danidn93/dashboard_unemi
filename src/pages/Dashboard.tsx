<<<<<<< HEAD
// ======================================================
// DASHBOARD INTERNO COMPLETO (CON BOTONES)
// ======================================================

import { useEffect, useRef, useState } from "react";
import { useParams, useLocation, useNavigate } from "react-router-dom";
import Chart from "chart.js/auto";

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

import { FileDown, Share2 } from "lucide-react";

// IMÁGENES PDF
import portadaImg from "@/assets/pdf/portada.png";
import curvaImg from "@/assets/pdf/curva.png";
import footerImg from "@/assets/pdf/footer.png";

// FUNCIÓN PDF
import { generateReportPDF } from "@/utils/generateReportPdf";

// ------------------------------------------------
// Tipos
// ------------------------------------------------
interface Carrera {
  nombre: string;
  total: number;
  criterios: number[];
}

interface Facultad {
  nombre: string;
  total: number;
  carreras: Carrera[];
}

interface Data {
  global: number;
  criterios: string[];
  facultades: Facultad[];
  datasetName: string;
  periodo: string;
  votos_por_numero?: any;
}

// Title Case
function toTitle(str: string) {
  return str
    .toLowerCase()
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export default function Dashboard() {
  const { versionId } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);

  const [selectedFacIdx, setSelectedFacIdx] = useState(0);
  const [selectedCarIdx, setSelectedCarIdx] = useState(0);

  // MODAL PDF
  const [modalPDF, setModalPDF] = useState(false);
  const [pdfFacultadIdx, setPdfFacultadIdx] = useState(0);
  const [pdfCarreraIdx, setPdfCarreraIdx] = useState(0);

  const canvases = {
    facultades: useRef<HTMLCanvasElement>(null),
    globalCriterios: useRef<HTMLCanvasElement>(null),
    detalle: useRef<HTMLCanvasElement>(null),
    radar: useRef<HTMLCanvasElement>(null),
  };

  const charts = useRef<Record<string, Chart>>({});

  // Remove white background
  useEffect(() => {
    const style = document.createElement("style");
    style.innerHTML = `
      body { margin: 0 !important; padding: 0 !important;
      background: linear-gradient(120deg,#1c3247 70%,#3c7aa0 100%) !important; }`;
    document.head.appendChild(style);
  }, []);

  // ========================================
  // CARGAR DATA
  // ========================================
  useEffect(() => {
    const cargar = async () => {
      try {
        // Obtener versión
        const vRes = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/dataset_versions?id=eq.${versionId}&select=periodo,dataset_id`,
          {
            headers: {
              apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
              Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
            },
          }
        );

        const version = (await vRes.json())[0];

        // Obtener dataset
        const dRes = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/rest/v1/datasets?id=eq.${version.dataset_id}&select=nombre`,
          {
            headers: {
              apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
              Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`,
            },
          }
        );

        const datasetName = (await dRes.json())[0]?.nombre || "Sin nombre";

        // Obtener análisis
        const aRes = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analisis-version`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              apikey: import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY,
              Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY}`,
            },
            body: JSON.stringify({ versionId }),
          }
        );

        const analisis = await aRes.json();

        setData({
          global: analisis.global,
          criterios: analisis.criterios,
          facultades: analisis.facultades,
          datasetName,
          periodo: version.periodo || "",
          votos_por_numero: analisis.votos_por_numero,
        });
      } catch (e) {
        alert("Error al cargar dashboard");
      } finally {
        setLoading(false);
      }
    };

    cargar();
  }, [versionId]);

  // ========================================
  // RENDER GRÁFICOS
  // ========================================
  useEffect(() => {
    if (!data) return;

    Object.values(charts.current).forEach((c) => c?.destroy());
    charts.current = {};

    // Plugins
    const barLabels = {
      id: "barLabels",
      afterDatasetsDraw(chart: Chart) {
        const ctx = chart.ctx;
        ctx.save();
        ctx.font = "bold 13px Segoe UI, Arial";
        ctx.fillStyle = "#fc7e00";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";

        chart.data.datasets.forEach((ds, i) => {
          chart.getDatasetMeta(i).data.forEach((bar: any, j: number) => {
            const val = ds.data[j] as number;
            ctx.fillText(val.toFixed(1) + "%", bar.x, bar.y - 6);
          });
        });

        ctx.restore();
      },
    };

    const radarLabels = {
      id: "radarLabels",
      afterDatasetsDraw(chart: Chart) {
        const scale = chart.scales["r"];
        if (!scale) return;

        const ctx = chart.ctx;
        ctx.save();
        ctx.font = "bold 10px Segoe UI, Arial";
        ctx.fillStyle = "#fc7e00";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        const ds = chart.data.datasets[0];
        const meta = chart.getDatasetMeta(0);

        meta.data.forEach((point: any, i: number) => {
          const value = ds.data[i] as number;
          const angle = scale.getIndexAngle(i) - Math.PI / 2;
          const radius = scale.getDistanceFromCenterForValue(value) + 18;

          const x = scale.xCenter + Math.cos(angle) * radius;
          const y = scale.yCenter + Math.sin(angle) * radius;

          ctx.fillText(value.toFixed(1) + "%", x, y);
        });

        ctx.restore();
      },
    };

    Chart.register(barLabels, radarLabels);

    // FACULTADES
    charts.current.facultades = new Chart(canvases.facultades.current!, {
      type: "bar",
      data: {
        labels: data.facultades.map((f) => toTitle(f.nombre)),
        datasets: [
          {
            data: data.facultades.map((f) => f.total),
            backgroundColor: ["#1c3247", "#fc7e00", "#f48521", "#4597bf"],
            borderRadius: 7,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false }, barLabels: true },
        scales: { y: { beginAtZero: true, max: 100 } },
      },
    });

    // PROM GLOBAL
    const proms = data.criterios.map((_, i) => {
      let sum = 0,
        count = 0;
      data.facultades.forEach((f) =>
        f.carreras.forEach((c) => {
          if (typeof c.criterios[i] === "number") {
            sum += c.criterios[i];
            count++;
          }
        })
      );
      return count ? sum / count : 0;
    });

    charts.current.global = new Chart(canvases.globalCriterios.current!, {
      type: "bar",
      data: {
        labels: data.criterios,
        datasets: [
          { data: proms, backgroundColor: "#fc7e00", borderRadius: 6 },
        ],
      },
      options: {
        plugins: { legend: { display: false }, barLabels: true },
        scales: { y: { max: 100 } },
      },
    });

    actualizarDetalle();
  }, [data]);

  const actualizarDetalle = () => {
    if (!data) return;

    const fac = data.facultades[selectedFacIdx];
    const car = fac.carreras[selectedCarIdx];

    // DETALLE BARRAS
    if (charts.current.detalle) charts.current.detalle.destroy();
    charts.current.detalle = new Chart(canvases.detalle.current!, {
      type: "bar",
      data: {
        labels: data.criterios,
        datasets: [
          {
            data: car.criterios,
            backgroundColor: "#fc7e00",
            borderRadius: 6,
          },
        ],
      },
      options: {
        plugins: { legend: { display: false }, barLabels: true },
        scales: { y: { max: 100 } },
      },
    });

    // RADAR
    if (charts.current.radar) charts.current.radar.destroy();
    charts.current.radar = new Chart(canvases.radar.current!, {
      type: "radar",
      data: {
        labels: data.criterios,
        datasets: [
          {
            label: toTitle(car.nombre),
            data: car.criterios,
            backgroundColor: "rgba(63,122,160,0.18)",
            borderColor: "#fc7e00",
            pointBackgroundColor: "#fc7e00",
          },
        ],
      },
      options: {
        plugins: { legend: { display: false }, tooltip: { enabled: false } },
        scales: {
          r: {
            suggestedMin: 60,
            suggestedMax: 100,
            pointLabels: { display: false },
          },
        },
      },
    });
  };

  useEffect(() => actualizarDetalle(), [
    selectedFacIdx,
    selectedCarIdx,
    data,
  ]);

  // ======================================
  // RENDER
  // ======================================
  if (loading)
    return (
      <div className="text-white text-3xl text-center mt-24">
        Cargando...
      </div>
    );

  if (!data)
    return (
      <div className="text-red-500 text-3xl text-center mt-24">
        Error al cargar datos
      </div>
    );

  const fac = data.facultades[selectedFacIdx];

  return (
    <div
      className="min-h-screen font-sans"
      style={{ background: "transparent" }}
    >
      {/* ============================== */}
      {/*     BOTONES                    */}
      {/* ============================== */}
      <div className="flex flex-col gap-3 w-48 ml-auto mr-8 mt-6">
        {/* PDF */}
        <Dialog open={modalPDF} onOpenChange={setModalPDF}>
          <Button
            className="bg-accent hover:bg-accent/90 text-accent-foreground rounded-lg h-12 text-base font-semibold"
            onClick={() => setModalPDF(true)}
          >
            <FileDown className="mr-2 h-5 w-5" /> Generar PDF
          </Button>

          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Generar Reporte PDF</DialogTitle>
              <DialogDescription>
                Selecciona la facultad y carrera.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div>
                <label className="text-sm font-semibold">Facultad:</label>
                <Select
                  value={pdfFacultadIdx.toString()}
                  onValueChange={(v) => {
                    setPdfFacultadIdx(+v);
                    setPdfCarreraIdx(0);
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {data.facultades.map((f, i) => (
                      <SelectItem key={i} value={i.toString()}>
                        {toTitle(f.nombre)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-semibold">Carrera:</label>
                <Select
                  value={pdfCarreraIdx.toString()}
                  onValueChange={(v) => setPdfCarreraIdx(+v)}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {data.facultades[pdfFacultadIdx].carreras.map((c, i) => (
                      <SelectItem key={i} value={i.toString()}>
                        {toTitle(c.nombre)} ({c.total}%)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button
                className="w-full h-11 text-base font-semibold"
                onClick={() => {
                  setModalPDF(false);

                  const fac = data.facultades[pdfFacultadIdx];
                  const car = fac.carreras[pdfCarreraIdx];

                  generateReportPDF({
                    data: {
                      facultad: toTitle(fac.nombre),
                      carrera: toTitle(car.nombre),
                      periodo: data.periodo,
                      introduccion: `Informe correspondiente a la carrera ${toTitle(
                        car.nombre
                      )}, de la ${toTitle(
                        fac.nombre
                      )}, en el período ${data.periodo}.`,
                      metodologia:
                        "El análisis considera valores por criterio, carrera y facultad.",
                      conclusiones:
                        "Los resultados evidencian un desempeño positivo.",
                      recomendaciones:
                        "Atender los criterios con menor puntuación.",
                    },
                    portadaImg,
                    curvaImg,
                    footerImg,
                    chartRefs: {
                      global: canvases.globalCriterios.current,
                      detalle: canvases.detalle.current,
                      radar: canvases.radar.current,
                    },
                  });
                }}
              >
                <FileDown className="mr-2 h-4 w-4" /> Generar Reporte
              </Button>
            </div>
          </DialogContent>
        </Dialog>

        {/* GESTIONAR LINKS */}
        <Button
          className="bg-accent hover:bg-accent/90 text-accent-foreground rounded-lg h-12 text-base font-semibold"
          onClick={() =>
            navigate(
              `/datasets/${data.datasetName}/versions/${versionId}/share-links`
            )
          }
        >
          <Share2 className="mr-2 h-5 w-5" /> Gestionar Links
        </Button>

        {/* COMPARTIR */}
        <Button
          className="bg-[#3c7aa0] hover:bg-[#3c7aa0]/90 text-white rounded-lg h-12 text-base font-semibold"
          onClick={async () => {
            try {
              const res = await fetch(
                `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/create-public-dashboard-link`,
                {
                  method: "POST",
                  headers: {
                    "Content-Type": "application/json",
                    apikey: import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY,
                    Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY}`,
                  },
                  body: JSON.stringify({ versionId }),
                }
              );

              const { url } = await res.json();
              await navigator.clipboard.writeText(url);
              alert("Link público copiado:\n" + url);
            } catch (err) {
              alert("Error al generar link público.");
            }
          }}
        >
          <Share2 className="mr-2 h-5 w-5" /> Compartir Dashboard
        </Button>
      </div>

      {/* ====================================================== */}
      {/*  CONTENIDO PRINCIPAL */}
      {/* ====================================================== */}

      <div
        style={{
          maxWidth: "1200px",
          margin: "2em auto",
          background: "white",
          borderRadius: "16px",
          padding: "36px 24px",
          boxShadow: "0 6px 24px rgba(28,50,71,0.13)",
        }}
      >
        <h1 className="text-3xl font-bold text-[#1c3247]">
          Dashboard de Facultades y Carreras
        </h1>

        <div className="mt-4 text-lg">
          <strong className="text-[#fc7e00]">Dataset:</strong>{" "}
          {data.datasetName} |
          <strong className="text-[#fc7e00] ml-3">Período:</strong>{" "}
          {data.periodo}
        </div>

        {/* GLOBAL */}
        <div className="flex items-center gap-4 mt-6">
          <span className="text-xl font-bold text-[#1c3247]">
            Porcentaje Global:
          </span>
          <div className="bg-[#fc7e00] text-white text-4xl font-bold px-10 py-4 rounded-xl">
            {data.global.toFixed(2)}%
          </div>
        </div>

        {/* FACULTADES */}
        <h2 className="text-[#1c3247] text-xl mt-10">
          Resumen General de Facultades
        </h2>
        <canvas ref={canvases.facultades}></canvas>

        {/* CRITERIOS */}
        <h2 className="text-[#1c3247] text-xl mt-10">
          Porcentaje Global por Criterio
        </h2>
        <canvas
          ref={canvases.globalCriterios}
          style={{ width: "100%", height: "300px" }}
        ></canvas>

        {/* DETALLE */}
        <h2 className="text-[#1c3247] text-xl mt-10">
          Detalle por Facultad
        </h2>

        <select
          value={selectedFacIdx}
          onChange={(e) => {
            setSelectedFacIdx(+e.target.value);
            setSelectedCarIdx(0);
          }}
          className="mt-3 border-2 border-[#3c7aa0] rounded-md p-2 text-lg"
        >
          {data.facultades.map((f, i) => (
            <option key={i} value={i}>
              {toTitle(f.nombre)}
            </option>
          ))}
        </select>

        <h3 className="mt-4 text-xl font-semibold">
          {toTitle(fac.nombre)} ({fac.total.toFixed(2)}%)
        </h3>

        {/* TABLA CARRERAS */}
        <table className="w-full mt-4 border-collapse">
          <thead className="bg-[#1c3247] text-white">
            <tr>
              <th className="p-2 text-left">Carrera</th>
              <th className="p-2 text-center">Total</th>
            </tr>
          </thead>
          <tbody>
            {fac.carreras.map((car, i) => {
              const color =
                car.total < 75
                  ? "#c0392b"
                  : car.total < 80
                  ? "#f39c12"
                  : "#27ae60";

              return (
                <tr key={i}>
                  <td className="p-2 border-b">{toTitle(car.nombre)}</td>
                  <td
                    className="p-2 text-center font-bold border-b"
                    style={{ color }}
                  >
                    {car.total.toFixed(1)}%
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* SELECT CARRERA */}
        <select
          value={selectedCarIdx}
          onChange={(e) => setSelectedCarIdx(+e.target.value)}
          className="mt-6 border-2 border-[#fc7e00] rounded-md p-2 text-lg"
          style={{ minWidth: "300px" }}
        >
          {fac.carreras.map((c, i) => (
            <option key={i} value={i}>
              {toTitle(c.nombre)}
            </option>
          ))}
        </select>

        {/* GRÁFICO DETALLE */}
        <canvas ref={canvases.detalle} className="w-full h-[300px]"></canvas>

        {/* RADAR */}
        <h3 className="text-[#1c3247] text-xl mt-10">Radar de la Carrera</h3>
        <canvas ref={canvases.radar} className="w-full h-[320px]"></canvas>
      </div>
    </div>
  );
}
=======
import { useParams } from "react-router-dom";
import { useState, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { ArrowLeft, Share2, FileDown } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { generarReportePDF } from "@/lib/pdfGenerator";
import {
  BarChart,
  Bar,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
} from "recharts";

// Mock data - esto vendría de la base de datos
const mockDashboardData = {
  criterios: [
    "Comunicación institucional",
    "Áreas verdes y recreación",
    "Servicio de cafetería o bares",
    "Prácticas preprofesionales / pasantías",
    "Servicios estudiantiles",
    "Atención de coordinación/directores",
    "Acceso a recursos tecnológicos",
    "Infraestructura",
    "Calidad de la enseñanza"
  ],
  facultades: [
    {
      nombre: "Facultad de Ingeniería",
      total: 78.5,
      carreras: [
        { nombre: "Industrial", total: 79.0, criterios: [79.8, 81.6, 76.4, 76.2, 79.4, 77.6, 79.0, 82.0, 79.2] },
        { nombre: "Software", total: 79.8, criterios: [79.4, 82.8, 77.6, 78.0, 78.0, 77.8, 81.2, 84.4, 79.8] },
        { nombre: "Alimentos", total: 77.6, criterios: [80.0, 86.6, 72.4, 76.6, 82.4, 81.6, 75.0, 81.6, 80.8] },
      ]
    },
    {
      nombre: "Facultad de Educación",
      total: 80.06,
      carreras: [
        { nombre: "Educación Presencial", total: 80.8, criterios: [79.6, 80.0, 78.4, 81.6, 81.6, 81.6, 81.0, 80.4, 80.4] },
        { nombre: "Educación en Línea", total: 79.4, criterios: [78.4, 79.0, 77.6, 79.6, 80.0, 80.0, 79.6, 80.0, 80.0] },
      ]
    },
  ]
};

const Dashboard = () => {
  const { datasetId, versionId } = useParams();
  const [selectedFacultad, setSelectedFacultad] = useState(0);
  const [selectedCarrera, setSelectedCarrera] = useState(0);
  const [pdfDialogOpen, setPdfDialogOpen] = useState(false);
  const [pdfFacultadIdx, setPdfFacultadIdx] = useState(0);
  const [pdfCarreraIdx, setPdfCarreraIdx] = useState(0);

  const globalPercentage = useMemo(() => {
    const total = mockDashboardData.facultades.reduce((sum, f) => sum + f.total, 0);
    return (total / mockDashboardData.facultades.length).toFixed(2);
  }, []);

  const facultadData = mockDashboardData.facultades[selectedFacultad];
  const carreraData = facultadData.carreras[selectedCarrera];

  const facultadesChartData = mockDashboardData.facultades.map(f => ({
    nombre: f.nombre.replace("Facultad de ", ""),
    total: f.total
  }));

  const criteriosGlobalesData = mockDashboardData.criterios.map((criterio, idx) => {
    let suma = 0;
    let count = 0;
    mockDashboardData.facultades.forEach(fac => {
      fac.carreras.forEach(car => {
        if (car.criterios[idx] !== undefined) {
          suma += car.criterios[idx];
          count++;
        }
      });
    });
    return {
      nombre: criterio,
      valor: count > 0 ? (suma / count).toFixed(2) : 0
    };
  });

  const carreraCriteriosData = mockDashboardData.criterios.map((criterio, idx) => ({
    criterio,
    valor: carreraData.criterios[idx] || 0
  }));

  const radarData = mockDashboardData.criterios.map((criterio, idx) => ({
    subject: criterio,
    value: carreraData.criterios[idx] || 0
  }));

  const COLORS = ['hsl(var(--primary))', 'hsl(var(--accent))', 'hsl(var(--secondary))', '#4597bf'];

  const generatePDF = async () => {
    try {
      toast.info("Generando PDF profesional...");
      
      const facultadSeleccionada = mockDashboardData.facultades[pdfFacultadIdx];
      const carreraSeleccionada = facultadSeleccionada.carreras[pdfCarreraIdx];
      
      // Preparar datos para el PDF
      const criteriosData = mockDashboardData.criterios.map((nombre, idx) => ({
        nombre,
        valor: carreraSeleccionada.criterios[idx] || 0
      }));
      
      await generarReportePDF({
        facultad: facultadSeleccionada.nombre,
        carrera: carreraSeleccionada.nombre,
        periodo: "1S-2025",
        muestra: 900,
        criterios: criteriosData,
        promedioGeneral: carreraSeleccionada.total / 20, // Convertir de porcentaje a escala 1-5
        porcentajeSatisfaccion: carreraSeleccionada.total
      });
      
      setPdfDialogOpen(false);
      toast.success("PDF generado correctamente");
    } catch (error) {
      console.error("Error generando PDF:", error);
      toast.error("Error al generar el PDF");
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-secondary p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <Link to={`/datasets/${datasetId}/versions`}>
            <Button variant="ghost" className="text-primary-foreground hover:bg-primary-foreground/10">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Volver a Versiones
            </Button>
          </Link>
          
          <Dialog open={pdfDialogOpen} onOpenChange={setPdfDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-accent hover:bg-accent/90 text-accent-foreground">
                <FileDown className="mr-2 h-4 w-4" />
                Generar PDF
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Generar Reporte PDF</DialogTitle>
                <DialogDescription>
                  Selecciona la facultad y carrera para generar el reporte de satisfacción estudiantil
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold">Facultad:</label>
                  <Select 
                    value={pdfFacultadIdx.toString()} 
                    onValueChange={(v) => {
                      setPdfFacultadIdx(parseInt(v));
                      setPdfCarreraIdx(0);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {mockDashboardData.facultades.map((fac, idx) => (
                        <SelectItem key={idx} value={idx.toString()}>
                          {fac.nombre}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-semibold">Carrera:</label>
                  <Select value={pdfCarreraIdx.toString()} onValueChange={(v) => setPdfCarreraIdx(parseInt(v))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {mockDashboardData.facultades[pdfFacultadIdx].carreras.map((car, idx) => (
                        <SelectItem key={idx} value={idx.toString()}>
                          {car.nombre} ({car.total}%)
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <Button onClick={generatePDF} className="w-full">
                  <FileDown className="mr-2 h-4 w-4" />
                  Generar Reporte
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <div id="dashboard-content">
          <div className="flex justify-between items-start mb-8">
            <div>
              <h1 className="text-4xl font-bold text-primary-foreground mb-2">
                Dashboard de Evaluación
              </h1>
              <p className="text-primary-foreground/80">Análisis de Facultades y Carreras</p>
            </div>
            <Link to={`/datasets/${datasetId}/versions/${versionId}/share-links`}>
              <Button className="bg-accent hover:bg-accent/90 text-accent-foreground">
                <Share2 className="mr-2 h-4 w-4" />
                Gestionar Links
              </Button>
            </Link>
          </div>

        {/* Porcentaje Global */}
        <Card className="mb-8 border-0 shadow-elegant">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <span className="text-lg font-semibold">Porcentaje Global de todas las Facultades:</span>
              <Badge className="text-3xl py-3 px-8 bg-accent hover:bg-accent text-accent-foreground font-bold">
                {globalPercentage}%
              </Badge>
            </div>
          </CardContent>
        </Card>

        {/* Resumen General de Facultades */}
        <Card className="mb-8 border-0 shadow-elegant">
          <CardHeader>
            <CardTitle>Resumen General de Facultades</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={facultadesChartData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="nombre" angle={-15} textAnchor="end" height={100} />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="total" radius={[8, 8, 0, 0]}>
                  {facultadesChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>

            <div className="mt-6 overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b-2 border-primary">
                    <th className="text-left py-3 px-4 font-bold">Facultad</th>
                    <th className="text-left py-3 px-4 font-bold">Total Global</th>
                    <th className="text-left py-3 px-4 font-bold">Mejor Carrera</th>
                    <th className="text-left py-3 px-4 font-bold">Menor Carrera</th>
                  </tr>
                </thead>
                <tbody>
                  {mockDashboardData.facultades.map((fac, idx) => {
                    const mejor = fac.carreras.reduce((prev, curr) => 
                      curr.total > prev.total ? curr : prev
                    );
                    const menor = fac.carreras.reduce((prev, curr) => 
                      curr.total < prev.total ? curr : prev
                    );
                    return (
                      <tr key={idx} className="border-b border-border">
                        <td className="py-3 px-4 font-semibold">{fac.nombre}</td>
                        <td className="py-3 px-4">
                          <Badge className="bg-accent hover:bg-accent">{fac.total.toFixed(2)}%</Badge>
                        </td>
                        <td className="py-3 px-4">{mejor.nombre} ({mejor.total}%)</td>
                        <td className="py-3 px-4">{menor.nombre} ({menor.total}%)</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        {/* Porcentaje Global por Criterio */}
        <Card className="mb-8 border-0 shadow-elegant">
          <CardHeader>
            <CardTitle>Porcentaje Global por Criterio (todas las facultades)</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={400}>
              <BarChart data={criteriosGlobalesData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="nombre" angle={-30} textAnchor="end" height={150} interval={0} />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="valor" fill="hsl(var(--accent))" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Detalle por Facultad */}
        <Card className="mb-8 border-0 shadow-elegant">
          <CardHeader>
            <CardTitle>Detalle por Facultad y Carrera</CardTitle>
            <CardDescription>Selecciona una facultad y carrera para ver el detalle</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-4 mb-6 flex-wrap">
              <div className="flex-1 min-w-[250px]">
                <label className="text-sm font-semibold mb-2 block">Facultad:</label>
                <Select value={selectedFacultad.toString()} onValueChange={(v) => {
                  setSelectedFacultad(parseInt(v));
                  setSelectedCarrera(0);
                }}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {mockDashboardData.facultades.map((fac, idx) => (
                      <SelectItem key={idx} value={idx.toString()}>
                        {fac.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="flex-1 min-w-[250px]">
                <label className="text-sm font-semibold mb-2 block">Carrera:</label>
                <Select value={selectedCarrera.toString()} onValueChange={(v) => setSelectedCarrera(parseInt(v))}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {facultadData.carreras.map((car, idx) => (
                      <SelectItem key={idx} value={idx.toString()}>
                        {car.nombre} ({car.total}%)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="mb-6">
              <h3 className="text-xl font-bold mb-4">
                {carreraData.nombre} - Total: {carreraData.total}%
              </h3>
              
              <div className="overflow-x-auto mb-6">
                <table className="w-full">
                  <thead>
                    <tr className="border-b-2 border-primary">
                      <th className="text-left py-2 px-4">Carrera</th>
                      <th className="text-left py-2 px-4">Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {facultadData.carreras.sort((a, b) => a.total - b.total).map((car, idx) => {
                      const alertClass = car.total < 77 ? "bg-red-100 text-red-800" : 
                                       car.total < 80 ? "bg-yellow-100 text-yellow-800" : 
                                       "bg-green-100 text-green-800";
                      return (
                        <tr key={idx} className="border-b border-border">
                          <td className="py-2 px-4">{car.nombre}</td>
                          <td className="py-2 px-4">
                            <Badge className={alertClass}>{car.total}%</Badge>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mb-8">
              <h3 className="text-xl font-semibold mb-4">Porcentaje por Criterio</h3>
              <ResponsiveContainer width="100%" height={400}>
                <BarChart data={carreraCriteriosData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="criterio" angle={-30} textAnchor="end" height={150} interval={0} />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Bar dataKey="valor" fill="hsl(var(--accent))" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div>
              <h3 className="text-xl font-semibold mb-4">Gráfico Radar</h3>
              <ResponsiveContainer width="100%" height={500}>
                <RadarChart data={radarData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="subject" />
                  <PolarRadiusAxis domain={[0, 100]} />
                  <Radar
                    name={carreraData.nombre}
                    dataKey="value"
                    stroke="hsl(var(--accent))"
                    fill="hsl(var(--accent))"
                    fillOpacity={0.3}
                  />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada
