<<<<<<< HEAD
// src/pages/PublicStaticDashboard.tsx

import { useParams } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import Chart from "chart.js/auto";
import ChartDataLabels from "chartjs-plugin-datalabels";

// ------------------------
// TIPOS
// ------------------------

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

interface AnalisisRaw {
  global: number;
  criterios: string[];
  facultades: Facultad[];
  [key: string]: any;
}

interface FiltersData {
  tipo: string;
  facultadNombre: string | null;
  carreraNombre: string | null;
  analisis: AnalisisRaw;
}

interface SharedRow {
  filters: FiltersData;
}

// ------------------------
// COMPONENTE
// ------------------------

export default function PublicStaticDashboard() {
  const { token } = useParams<{ token: string }>();

  const [loading, setLoading] = useState(true);
  const [datos, setDatos] = useState<{
    global: number;
    criteriosLista: string[];
    facultades: Facultad[];
  } | null>(null);

  const [facultadSel, setFacultadSel] = useState("");
  const [carreraSel, setCarreraSel] = useState("");

  // -----------------------------------
  // CARGAR DATOS DESDE SUPABASE
  // -----------------------------------

  useEffect(() => {
    const cargarDatos = async () => {
      try {
        const { data, error } = await supabase
          .from("share_links")
          .select("filters")
          .eq("token", token)
          .single<SharedRow>();

        if (error) throw error;
        if (!data?.filters?.analisis) {
          throw new Error("Filtros inválidos o análisis no encontrado");
        }

        const raw = data.filters.analisis as AnalisisRaw;

        const analisisAdaptado = {
          global: Number(raw.global ?? 0),
          criteriosLista: Array.isArray(raw.criterios) ? raw.criterios : [],
          facultades: Array.isArray(raw.facultades) ? raw.facultades : [],
        };

        if (
          isNaN(analisisAdaptado.global) ||
          !Array.isArray(analisisAdaptado.criteriosLista) ||
          !Array.isArray(analisisAdaptado.facultades)
        ) {
          throw new Error("Estructura de datos inválida");
        }

        if (analisisAdaptado.facultades.length === 0) {
          throw new Error("No existen facultades en el análisis");
        }

        setDatos(analisisAdaptado);

        const f0 = analisisAdaptado.facultades[0];
        setFacultadSel(f0.nombre);

        if (f0.carreras.length > 0) {
          setCarreraSel(f0.carreras[0].nombre);
        }
      } catch (err) {
        console.error("Error cargando dashboard:", err);
        setDatos(null);
      } finally {
        setLoading(false);
      }
    };

    cargarDatos();
  }, [token]);

  // -----------------------------------
  // BUSCAR FACULTAD Y CARRERA
  // -----------------------------------

  const facultad = datos?.facultades.find((f) => f.nombre === facultadSel);
  const carrera = facultad?.carreras.find((c) => c.nombre === carreraSel);

  // -----------------------------------
  // RENDER GLOBAL
  // -----------------------------------

  const renderGlobal = () => {
    const el = document.getElementById("totalGlobal");
    if (el && datos) {
      el.innerText = datos.global.toFixed(2).replace(".", ",") + "%";
    }
  };

  let chart1: Chart | null = null;

  const renderCarreras = () => {
    const ctx = document.getElementById("chartCarreras") as HTMLCanvasElement;
    if (!ctx || !facultad) return;
    if (chart1) chart1.destroy();

    chart1 = new Chart(ctx, {
      type: "bar",
      plugins: [ChartDataLabels],
      data: {
        labels: facultad.carreras.map((c) => c.nombre),
        datasets: [
          {
            data: facultad.carreras.map((c) => c.total),
            backgroundColor: "#009639",
            borderColor: "#003A63",
            borderWidth: 2,
          },
        ],
      },
      options: {
        indexAxis: "y",
        plugins: {
          legend: { display: false },
          datalabels: {
            color: "white",
            font: { size: 14, weight: "bold" },
            formatter: (v: number) => v.toFixed(2).replace(".", ",") + "%",
          },
        },
      },
    });
  };

  let chart2: Chart | null = null;

  const renderCriterios = () => {
    const ctx = document.getElementById("chartCriterios") as HTMLCanvasElement;
    if (!ctx || !carrera || !datos) return;
    if (chart2) chart2.destroy();

    chart2 = new Chart(ctx, {
      type: "bar",
      plugins: [ChartDataLabels],
      data: {
        labels: datos.criteriosLista,
        datasets: [
          {
            label: carrera.nombre,
            data: carrera.criterios,
            backgroundColor: "#009639",
            borderColor: "#003A63",
            borderWidth: 2,
          },
        ],
      },
      options: {
        plugins: {
          title: {
            display: true,
            text: carrera.nombre,
            color: "#003A63",
            font: { size: 20 },
          },
          datalabels: {
            color: "white",
            font: { size: 14, weight: "bold" },
            formatter: (v: number) => v.toFixed(2).replace(".", ",") + "%",
          },
        },
        scales: { y: { beginAtZero: true, max: 100 } },
      },
    });
  };

  useEffect(() => {
    if (!datos || !facultad || !carrera) return;

    const t = setTimeout(() => {
      renderGlobal();
      renderCarreras();
      renderCriterios();
    }, 100);

    return () => clearTimeout(t);
  }, [datos, facultadSel, carreraSel]);

  // -----------------------------------
  // UI
  // -----------------------------------

  if (loading)
    return (
      <div className="min-h-screen flex items-center justify-center text-2xl">
        Cargando...
      </div>
    );

  if (!datos)
    return (
      <div className="min-h-screen flex items-center justify-center text-xl text-red-600">
        Link no válido
      </div>
    );

  return (
    <div
      style={{
        background: "#f8f9fa",
        minHeight: "100vh",
        padding: "40px 20px",
        fontFamily: "Arial, sans-serif",
      }}
    >
      <h1 className="text-center text-4xl font-bold text-[#003A63] mb-10">
        Dashboard de Satisfacción Estudiantil - UNEMI
      </h1>

      <div className="max-w-6xl mx-auto space-y-12">
        {/* GLOBAL */}
        <div className="bg-[#003A63] text-white p-10 rounded-2xl text-center">
          <h2 className="text-3xl mb-4">Percepción Global</h2>
          <div id="totalGlobal" className="text-8xl font-bold">
            0%
          </div>
        </div>

        {/* FACULTADES */}
        <div className="bg-white p-8 rounded-2xl shadow-xl">
          <select
            value={facultadSel}
            onChange={(e) => {
              setFacultadSel(e.target.value);
              const f = datos.facultades.find((x) => x.nombre === e.target.value);
              if (f?.carreras[0]) setCarreraSel(f.carreras[0].nombre);
            }}
            className="w-full p-4 text-lg border-2 border-[#003A63] rounded-xl mb-6"
          >
            {datos.facultades.map((f) => (
              <option key={f.nombre} value={f.nombre}>
                {f.nombre}
              </option>
            ))}
          </select>

          {facultad && (
            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-[#003A63] mb-2">
                {facultad.nombre}
              </h2>
              <div className="text-7xl font-bold text-[#009639]">
                {facultad.total.toFixed(2).replace(".", ",")}%
              </div>
            </div>
          )}

          <canvas id="chartCarreras" height="120"></canvas>
        </div>

        {/* CARRERAS */}
        {facultad && (
          <div className="bg-white p-8 rounded-2xl shadow-xl">
            <select
              value={carreraSel}
              onChange={(e) => setCarreraSel(e.target.value)}
              className="w-full p-4 text-lg border-2 border-[#009639] rounded-xl mb-6"
            >
              {facultad.carreras.map((c) => (
                <option key={c.nombre} value={c.nombre}>
                  {c.nombre}
                </option>
              ))}
            </select>

            <canvas id="chartCriterios" height="140"></canvas>
          </div>
        )}
      </div>
    </div>
  );
}
=======
import { useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Filter, Download } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { ChartSelector } from "@/components/charts/ChartSelector";
import { ChartCanvas, ChartType, ChartConfig } from "@/components/charts/ChartCanvas";
import { ChartConfigDialog } from "@/components/charts/ChartConfigDialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";

const PublicDashboard = () => {
  const { token } = useParams();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [linkData, setLinkData] = useState<any>(null);
  const [data, setData] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [charts, setCharts] = useState<ChartConfig[]>([]);
  const [pendingChartType, setPendingChartType] = useState<ChartType | null>(null);
  const [configDialogOpen, setConfigDialogOpen] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [analisis, setAnalisis] = useState<any[]>([]);
  const rowsPerPage = 10;

  useEffect(() => {
    loadPublicData();
  }, [token]);

  const loadPublicData = async () => {
    try {
      // Cargar información del link
      const { data: linkInfo, error: linkError } = await supabase
        .from("share_links")
        .select("*")
        .eq("token", token)
        .single();

      if (linkError) throw linkError;

      setLinkData(linkInfo);

      // Cargar los datos de la versión
      const { data: versionData, error: versionError } = await supabase
        .from("dataset_versions")
        .select("data")
        .eq("id", linkInfo.version_id)
        .single();

      if (versionError) throw versionError;

      let dataArray = versionData.data as any[];

      // Aplicar filtros si existen en el link
      if (linkInfo.filters && typeof linkInfo.filters === 'object') {
        const linkFilters = linkInfo.filters as Record<string, string>;
        
        dataArray = dataArray.filter(row => {
          return Object.entries(linkFilters).every(([column, value]) => {
            return String(row[column]).trim() === String(value).trim();
          });
        });
      }

      // Extraer headers
      if (dataArray.length > 0) {
        setHeaders(Object.keys(dataArray[0]));
      }

      setData(dataArray);

      // Cargar análisis de comentarios si existen
      const { data: analisisData } = await supabase
        .from("analisis_comentarios")
        .select("*")
        .eq("version_id", linkInfo.version_id);

      if (analisisData) {
        // Filtrar análisis según los filtros del link
        let filteredAnalisis = analisisData;
        if (linkInfo.filters && typeof linkInfo.filters === 'object') {
          const linkFilters = linkInfo.filters as Record<string, any>;
          
          filteredAnalisis = analisisData.filter(item => {
            // Si hay filtro de facultad, aplicarlo
            if (linkFilters['Facultad'] && item.facultad_nombre !== linkFilters['Facultad']) {
              return false;
            }
            // Si hay filtro de carrera, aplicarlo
            if (linkFilters['Carrera'] && item.carrera_nombre !== linkFilters['Carrera']) {
              return false;
            }
            return true;
          });
        }
        setAnalisis(filteredAnalisis);
      }
    } catch (error: any) {
      toast({
        title: "Error al cargar datos",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getFilteredData = () => {
    return data.filter(row => {
      return Object.entries(filters).every(([key, value]) => {
        if (!value || value === "ALL") return true;
        return String(row[key]) === value;
      });
    });
  };

  const getUniqueValues = (column: string): string[] => {
    const values = data
      .map(row => row[column])
      .filter(val => {
        if (val === undefined || val === null) return false;
        const strVal = String(val).trim();
        return strVal !== "";
      })
      .map(val => String(val).trim());
    return Array.from(new Set(values));
  };

  const handleDragStart = (type: ChartType) => {
    setPendingChartType(type);
    setConfigDialogOpen(true);
  };

  const handleChartConfirm = (title: string, columns: string[], dataKey?: string) => {
    if (!pendingChartType) return;
    
    const newChart: ChartConfig = {
      id: Date.now().toString(),
      type: pendingChartType,
      title,
      columns,
      dataKey
    };
    
    setCharts([...charts, newChart]);
    setPendingChartType(null);
  };

  const handleRemoveChart = (id: string) => {
    setCharts(charts.filter(c => c.id !== id));
  };

  const handleUpdateChart = (id: string, config: Partial<ChartConfig>) => {
    setCharts(charts.map(c => c.id === id ? { ...c, ...config } : c));
  };

  const exportAllAsPDF = async () => {
    try {
      const pdf = new jsPDF("p", "mm", "a4");
      
      // Título
      pdf.setFontSize(20);
      pdf.text("Dashboard - UNEMI", 105, 20, { align: "center" });
      
      // Capturar gráficos
      const chartElements = document.querySelectorAll('[id^="chart-"]');
      let yPosition = 40;
      
      for (let i = 0; i < chartElements.length; i++) {
        const element = chartElements[i] as HTMLElement;
        const canvas = await html2canvas(element);
        const imgData = canvas.toDataURL("image/png");
        
        if (i > 0) {
          pdf.addPage();
          yPosition = 20;
        }
        
        pdf.addImage(imgData, "PNG", 10, yPosition, 190, 100);
      }
      
      pdf.save("dashboard-completo.pdf");
      toast({
        title: "Exportado",
        description: "Dashboard exportado como PDF",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo exportar el PDF",
        variant: "destructive",
      });
    }
  };

  const filteredData = getFilteredData();
  const startIndex = (currentPage - 1) * rowsPerPage;
  const endIndex = startIndex + rowsPerPage;
  const paginatedData = filteredData.slice(startIndex, endIndex);
  const totalPages = Math.ceil(filteredData.length / rowsPerPage);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-secondary flex items-center justify-center">
        <div className="text-primary-foreground text-xl">Cargando dashboard...</div>
      </div>
    );
  }

  if (!linkData) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-secondary flex items-center justify-center">
        <Card className="p-8">
          <CardTitle className="text-center text-destructive">Link no válido o expirado</CardTitle>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-secondary p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="text-primary-foreground">
            <h1 className="text-4xl font-bold">Dashboard Público - UNEMI</h1>
            <p className="text-primary-foreground/80">{filteredData.length} registros disponibles</p>
          </div>
          <Button 
            onClick={exportAllAsPDF}
            className="bg-accent hover:bg-accent/90"
          >
            <Download className="mr-2 h-4 w-4" />
            Exportar Todo como PDF
          </Button>
        </div>

        {/* Análisis de Comentarios */}
        {analisis.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {analisis.map((item, index) => (
              <Card key={index} className="border-0 shadow-elegant">
                <CardHeader>
                  <CardTitle className="text-lg">
                    {item.facultad_nombre}
                    {item.carrera_nombre && ` - ${item.carrera_nombre}`}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Comentario Positivo */}
                  <div className="bg-success/10 border border-success/20 rounded-lg p-4">
                    <h4 className="font-semibold text-success mb-2 flex items-center gap-2">
                      👍 Comentario Más Positivo
                    </h4>
                    <p className="text-sm text-foreground/80 italic">"{item.comentario_positivo}"</p>
                  </div>

                  {/* Comentario Negativo */}
                  <div className="bg-destructive/10 border border-destructive/20 rounded-lg p-4">
                    <h4 className="font-semibold text-destructive mb-2 flex items-center gap-2">
                      👎 Comentario Más Negativo
                    </h4>
                    <p className="text-sm text-foreground/80 italic">"{item.comentario_negativo}"</p>
                  </div>

                  {/* Recomendaciones */}
                  <div className="bg-accent/10 border border-accent/20 rounded-lg p-4">
                    <h4 className="font-semibold text-accent mb-2 flex items-center gap-2">
                      💡 Recomendaciones
                    </h4>
                    <p className="text-sm text-foreground/80 whitespace-pre-line">{item.recomendaciones}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Filtros */}
        {linkData.link_type === "quick" && (
          <Card className="border-0 shadow-elegant">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Filter className="h-5 w-5" />
                Filtros
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {headers.slice(0, 6).map((header) => (
                  <div key={header} className="space-y-2">
                    <label className="text-sm font-medium">{header}</label>
                    <Select
                      value={filters[header] || "ALL"}
                      onValueChange={(value) => setFilters({ ...filters, [header]: value })}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Todos" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="ALL">Todos</SelectItem>
                        {getUniqueValues(header).map((value) => (
                          <SelectItem key={value} value={value}>
                            {value}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                ))}
              </div>
              <Button variant="outline" className="mt-4" onClick={() => setFilters({})}>
                Limpiar Filtros
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Selector de Gráficos */}
        <ChartSelector onDragStart={handleDragStart} />

        {/* Lienzo de Gráficos */}
        <ChartCanvas
          charts={charts}
          data={filteredData}
          onRemoveChart={handleRemoveChart}
          onUpdateChart={handleUpdateChart}
        />

        {/* Dialog de Configuración */}
        {pendingChartType && (
          <ChartConfigDialog
            open={configDialogOpen}
            onOpenChange={setConfigDialogOpen}
            chartType={pendingChartType}
            headers={headers}
            onConfirm={handleChartConfirm}
          />
        )}

        {/* Tabla de Datos */}
        <Card className="border-0 shadow-elegant">
          <CardHeader>
            <CardTitle>Datos ({filteredData.length} registros)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    {headers.map((header) => (
                      <TableHead key={header}>{header}</TableHead>
                    ))}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedData.map((row, idx) => (
                    <TableRow key={idx}>
                      {headers.map((header) => (
                        <TableCell key={header}>{String(row[header] || "-")}</TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            
            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-4">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  Anterior
                </Button>
                <span className="text-sm">
                  Página {currentPage} de {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  Siguiente
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default PublicDashboard;
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada
