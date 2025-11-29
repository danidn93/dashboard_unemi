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
