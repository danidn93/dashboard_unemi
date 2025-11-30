// =====================================
// DASHBOARD.TSX COMPLETO REDISEÑADO
// =====================================

import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import Chart from "chart.js/auto";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";

import { FileDown, Share2 } from "lucide-react";

import portadaImg from "@/assets/pdf/portada.png";
import curvaImg from "@/assets/pdf/curva.png";
import footerImg from "@/assets/pdf/footer.png";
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

// ------------------------------------------------
// Función para primera letra en mayúscula por palabra
// ------------------------------------------------
function toTitle(str: string) {
  return str
    .toLowerCase()
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

// ------------------------------------------------
// Dashboard principal
// ------------------------------------------------
export default function Dashboard() {
  const { versionId, datasetId } = useParams<{ versionId: string; datasetId: string }>();
  const navigate = useNavigate();

  const [data, setData] = useState<Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedFacIdx, setSelectedFacIdx] = useState(0);
  const [selectedCarIdx, setSelectedCarIdx] = useState(0);

  // Modal PDF
  const [modalPDF, setModalPDF] = useState(false);
  const [pdfFacultadIdx, setPdfFacultadIdx] = useState(0);
  const [pdfCarreraIdx, setPdfCarreraIdx] = useState(0);

  // ------------------------------------------------
  // Canvases y gráficos
  // ------------------------------------------------
  const canvases = {
    facultades: useRef<HTMLCanvasElement>(null),
    globalCriterios: useRef<HTMLCanvasElement>(null),
    detalle: useRef<HTMLCanvasElement>(null),
    radar: useRef<HTMLCanvasElement>(null),
  };

  const charts = useRef<Record<string, Chart>>({});

  // ------------------------------------------------
  // Quitar línea blanca global
  // ------------------------------------------------
  useEffect(() => {
    const style = document.createElement("style");
    style.innerHTML = `
      body {
        margin: 0 !important;
        padding: 0 !important;
        background: linear-gradient(120deg,#1c3247 70%,#3c7aa0 100%) !important;
      }
    `;
    document.head.appendChild(style);
  }, []);

  // ------------------------------------------------
  // Cargar datos desde Supabase
  // ------------------------------------------------
  useEffect(() => {
    const cargar = async () => {
      try {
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

        const aRes = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/analisis-version`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              apikey:
                import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
                import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY,
              Authorization: `Bearer ${
                import.meta.env.VITE_SUPABASE_SERVICE_ROLE_KEY ||
                import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
              }`,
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
          periodo: version.periodo || "Sin período",
          votos_por_numero: analisis.votos_por_numero,
        });
      } catch (err) {
        console.error(err);
        alert("Error al cargar dashboard");
      } finally {
        setLoading(false);
      }
    };

    if (versionId) cargar();
  }, [versionId]);

  // ------------------------------------------------
  // Render gráficos cuando data cambia
  // ------------------------------------------------
  useEffect(() => {
    if (!data) return;

    Object.values(charts.current).forEach((c) => c.destroy());
    charts.current = {};

    // --------------------------
    // PLUGIN etiquetas barras
    // --------------------------
    const barLabels = {
      id: "barLabels",
      afterDatasetsDraw(chart: Chart) {
        const ctx = chart.ctx;
        ctx.save();
        ctx.font = "bold 13px 'Segoe UI', Arial";
        ctx.fillStyle = "#fc7e00";
        ctx.textAlign = "center";
        ctx.textBaseline = "bottom";

        chart.data.datasets.forEach((dataset, i) => {
          chart.getDatasetMeta(i).data.forEach((bar: any, j) => {
            const value = dataset.data[j];
            if (typeof value === "number") {
              ctx.fillText(value.toFixed(2) + "%", bar.x, bar.y - 6);
            }
          });
        });

        ctx.restore();
      },
    };

    // --------------------------
    // PLUGIN radar corregido
    // --------------------------
    const radarLabels = {
      id: "radarLabels",
      afterDatasetsDraw(chart: Chart) {
        const scale = chart.scales["r"];
        if (!scale) return;

        const ctx = chart.ctx;

        ctx.save();
        ctx.font = "bold 10px 'Segoe UI', Arial";
        ctx.fillStyle = "#fc7e00";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        const dataset = chart.data.datasets[0];
        const meta = chart.getDatasetMeta(0);

        meta.data.forEach((point: any, i: number) => {
          const value = dataset.data[i];

          if (typeof value === "number") {
            const angle = scale.getIndexAngle(i) - Math.PI / 2;
            const radius = scale.getDistanceFromCenterForValue(value) + 16;

            const x = scale.xCenter + Math.cos(angle) * radius;
            const y = scale.yCenter + Math.sin(angle) * radius;

            ctx.fillText(value.toFixed(1) + "%", x, y);
          }
        });

        ctx.restore();
      },
    };

    Chart.register(barLabels, radarLabels);

    // ------------------------------------------------
    // Gráfico Facultades
    // ------------------------------------------------
    charts.current.facultades = new Chart(canvases.facultades.current!, {
      type: "bar",
      data: {
        labels: data.facultades.map((f) => f.nombre.split(" ")),
        datasets: [
          {
            data: data.facultades.map((f) => f.total),
            backgroundColor: ["#1c3247", "#fc7e00", "#f48521", "#4597bf"],
            borderRadius: 7,
          },
        ],
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false }, barLabels: true },
        scales: {
          y: { beginAtZero: true, max: 100 },
          x: { ticks: { font: { weight: "bold", size: 13 } } },
        },
      },
    });

    // ------------------------------------------------
    // Gráfico Global Criterios
    // ------------------------------------------------
    const promedios = data.criterios.map((_, i) => {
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
      return count > 0 ? sum / count : 0;
    });

    charts.current.global = new Chart(canvases.globalCriterios.current!, {
      type: "bar",
      data: {
        labels: data.criterios,
        datasets: [
          { data: promedios, backgroundColor: "#fc7e00", borderRadius: 6 },
        ],
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false }, barLabels: true },
        scales: { y: { max: 100 } },
      },
    });

    actualizarDetalle();
  }, [data]);

  // ------------------------------------------------
  // Actualizar gráfico de Facultad/Carrera seleccionada
  // ------------------------------------------------
  const actualizarDetalle = () => {
    if (!data) return;

    const fac = data.facultades[selectedFacIdx];
    const car = fac.carreras[selectedCarIdx];

    // Barras
    if (charts.current.detalle) charts.current.detalle.destroy();
    charts.current.detalle = new Chart(canvases.detalle.current!, {
      type: "bar",
      data: {
        labels: data.criterios,
        datasets: [
          { data: car.criterios, backgroundColor: "#fc7e00", borderRadius: 6 },
        ],
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false }, barLabels: true },
        scales: { y: { max: 100 } },
      },
    });

    // Radar
    if (charts.current.radar) charts.current.radar.destroy();
    charts.current.radar = new Chart(canvases.radar.current!, {
      type: "radar",
      data: {
        labels: data.criterios.map((label) =>
          label.length > 28 ? label.match(/.{1,28}/g)! : label
        ),
        datasets: [
          {
            label: car.nombre,
            data: car.criterios,
            backgroundColor: "rgba(63,122,160,0.18)",
            borderColor: "#fc7e00",
            pointBackgroundColor: "#fc7e00",
          },
        ],
      },
      options: {
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          r: {
            suggestedMin: 60,
            suggestedMax: 100,
            pointLabels: {
              font: { size: 10, weight: "bold" },
              padding: 10,
            },
          },
        },
      },
    });
  };

  useEffect(() => {
    if (data) actualizarDetalle();
  }, [selectedFacIdx, selectedCarIdx, data]);

  // ------------------------------------------------
  // Render principal
  // ------------------------------------------------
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
    <div className="min-h-screen font-sans" style={{ background: "transparent" }}>
      
      {/* ------------------------- */}
      {/* BOTONES SUPERIORES SHADCN */}
      {/* ------------------------- */}
      <div className="flex flex-col gap-3 w-48 ml-auto mr-8 mt-6">

        {/* BOTÓN: GENERAR PDF */}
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
                Selecciona la facultad y carrera para generar el reporte.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">

              {/* SELECT DE FACULTAD */}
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
                    {data.facultades.map((f, idx) => (
                      <SelectItem key={idx} value={idx.toString()}>
                        {f.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* SELECT DE CARRERA */}
              <div className="space-y-2">
                <label className="text-sm font-semibold">Carrera:</label>
                <Select
                  value={pdfCarreraIdx.toString()}
                  onValueChange={(v) => setPdfCarreraIdx(parseInt(v))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {data.facultades[pdfFacultadIdx].carreras.map((c, idx) => (
                      <SelectItem key={idx} value={idx.toString()}>
                        {c.nombre} ({c.total}%)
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
                      introduccion: `El presente informe corresponde al estudio de satisfacción estudiantil aplicado a la carrera ${toTitle(
                        car.nombre
                      )}, perteneciente a la ${toTitle(
                        fac.nombre
                      )}, durante el período ${data.periodo}.`,
                      metodologia:
                        "El análisis considera resultados agregados por criterio, carrera y facultad, con base en la Encuesta Institucional de Satisfacción Estudiantil aplicada en línea.",
                      conclusiones:
                        "Los valores globales reflejan una percepción favorable del estudiantado y permiten identificar áreas de fortaleza y oportunidades de mejora.",
                      recomendaciones:
                        "Se recomienda fortalecer los criterios con puntuaciones más bajas y mantener prácticas institucionales con alta valoración.",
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

        {/* BOTÓN: GESTIONAR LINKS */}
        <Button
          className="bg-accent hover:bg-accent/90 text-accent-foreground rounded-lg h-12 text-base font-semibold"
          onClick={() =>
            navigate(`/datasets/${datasetId}/versions/${versionId}/share-links`)
          }
        >
          <Share2 className="mr-2 h-5 w-5" /> Gestionar Links
        </Button>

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

              alert("Link público copiado al portapapeles:\n" + url);
            } catch (e) {
              console.error(e);
              alert("Error al generar link público");
            }
          }}
        >
          <Share2 className="mr-2 h-5 w-5" /> Compartir Dashboard
        </Button>

      </div>
      {/* ------------------------- */}

      {/* RESTO DEL CONTENIDO */}
      {/* ------------------------- */}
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
          <strong className="text-[#fc7e00]">Dataset:</strong> {data.datasetName} |
          <strong className="text-[#fc7e00] ml-3">Período:</strong> {data.periodo}
        </div>

        {/* GLOBAL */}
        <div className="flex items-center gap-4 mt-6">
          <span className="text-xl font-bold text-[#1c3247]">
            Porcentaje Global de las Facultades:
          </span>
          <div className="bg-[#fc7e00] text-white text-4xl font-bold px-10 py-4 rounded-xl">
            {data.global.toFixed(2)}%
          </div>
        </div>

        {/* GRÁFICO DE FACULTADES */}
        <h2 className="text-[#1c3247] text-xl mt-10">Resumen General de Facultades</h2>
        <canvas ref={canvases.facultades}></canvas>

        {/* TABLA RESUMEN */}
        <table className="w-full mt-6">
          <thead className="bg-[#3c7aa0] text-white">
            <tr>
              <th className="p-3 text-left">Facultad</th>
              <th>Global</th>
              <th>Mejor Carrera</th>
              <th>Peor Carrera</th>
            </tr>
          </thead>

          <tbody>
            {data.facultades.map((f) => {
              const mejor = f.carreras.reduce((a, b) => (a.total > b.total ? a : b));
              const peor = f.carreras.reduce((a, b) => (a.total < b.total ? a : b));

              return (
                <tr key={f.nombre}>
                  <td className="p-3 font-semibold">{f.nombre}</td>
                  <td className="text-center">
                    <span className="px-4 py-1 rounded-md bg-[#fc7e00] text-white font-bold">
                      {f.total.toFixed(2)}%
                    </span>
                  </td>
                  <td>{mejor.nombre} ({mejor.total.toFixed(2)}%)</td>
                  <td>{peor.nombre} ({peor.total.toFixed(2)}%)</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* CRITERIOS GLOBALES */}
        <h2 className="text-[#1c3247] text-xl mt-10">Porcentaje Global por Criterio</h2>
        <canvas
          ref={canvases.globalCriterios}
          style={{ width: "100%", height: "280px" }}
        ></canvas>

        {/* --------------------------------------------- */}
        {/* DETALLE POR FACULTAD */}
        {/* --------------------------------------------- */}
        <h2 className="text-[#1c3247] text-xl mt-10">Detalle por Facultad</h2>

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
              {f.nombre}
            </option>
          ))}
        </select>

        <h3 className="mt-4 text-xl font-semibold">
          {fac.nombre} ({fac.total.toFixed(2)}%)
        </h3>

        {/* TABLA DE CARRERAS */}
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
                  <td className="p-2 border-b">{car.nombre}</td>
                  <td className="p-2 text-center font-bold border-b" style={{ color }}>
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
              {c.nombre}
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
