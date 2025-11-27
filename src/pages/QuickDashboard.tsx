import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { Upload, Filter, BarChart3, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import Papa from "papaparse";

const QuickDashboard = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<any[]>([]);
  const [headers, setHeaders] = useState<string[]>([]);
  const [selectedFilters, setSelectedFilters] = useState<Record<string, string>>({});
  const [chartColumn, setChartColumn] = useState<string>("");

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        try {
          const parsedData = results.data as any[];
          if (!parsedData || parsedData.length === 0) {
            toast.error("El archivo está vacío");
            return;
          }

          // Filter out empty headers and trim whitespace, ensure no empty strings
          const firstRow = parsedData[0] || {};
          const cols = Object.keys(firstRow)
            .filter(key => key && typeof key === 'string' && key.trim() !== "")
            .map(key => key.trim());

          if (cols.length === 0) {
            toast.error("No se encontraron columnas válidas");
            return;
          }

          console.log("Columnas detectadas:", cols);
          console.log("Primera fila de datos:", firstRow);
          
          setHeaders(cols);
          setData(parsedData);
          setChartColumn("");
          setSelectedFilters({});
          toast.success(`Archivo cargado: ${parsedData.length} registros, ${cols.length} columnas`);
        } catch (error) {
          console.error("Error procesando archivo:", error);
          toast.error("Error al procesar el archivo");
        }
      },
      error: (error) => {
        console.error("Error parseando archivo:", error);
        toast.error("Error al cargar el archivo");
      }
    });
  };

  const getFilteredData = () => {
    return data.filter(row => {
      return Object.entries(selectedFilters).every(([key, value]) => {
        if (!value || value === "all") return true;
        return row[key]?.toString() === value;
      });
    });
  };

  const getUniqueValues = (column: string) => {
    if (!column || !data || data.length === 0) return [];
    
    const values = data
      .map(row => row[column])
      .filter(val => val !== null && val !== undefined)
      .map(val => String(val).trim())
      .filter(val => val !== "");
    
    return [...new Set(values)];
  };

  const getChartData = () => {
    if (!chartColumn) return [];
    const filtered = getFilteredData();
    const counts = filtered.reduce((acc, row) => {
      const value = row[chartColumn]?.toString() || "Sin datos";
      acc[value] = (acc[value] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  };

  const COLORS = ['hsl(var(--primary))', 'hsl(var(--secondary))', 'hsl(var(--accent))', '#fbbf24', '#34d399', '#f87171'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-background to-secondary/20 p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold">Dashboard Rápido</h1>
            <p className="text-muted-foreground">Carga un archivo y crea visualizaciones al instante</p>
          </div>
          <Button variant="outline" onClick={() => navigate("/")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver
          </Button>
        </div>

        {/* File Upload */}
        {data.length === 0 && (
          <Card>
            <CardContent className="pt-6">
              <div className="flex flex-col items-center justify-center space-y-4 py-12">
                <Upload className="h-16 w-16 text-muted-foreground" />
                <div className="text-center">
                  <h3 className="text-lg font-semibold mb-2">Carga tu archivo CSV o Excel</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Las columnas se convertirán automáticamente en filtros
                  </p>
                  <Button onClick={() => document.getElementById('quick-file-upload')?.click()}>
                    Seleccionar Archivo
                  </Button>
                  <input
                    id="quick-file-upload"
                    type="file"
                    accept=".csv,.xlsx,.xls"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Filters */}
        {data.length > 0 && (
          <>
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Filter className="h-5 w-5" />
                  Filtros
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-4">
                  {headers.map(header => (
                    <div key={header} className="space-y-2">
                      <label className="text-sm font-medium">{header}</label>
                      <Select
                        value={selectedFilters[header] || "all"}
                        onValueChange={(value) => setSelectedFilters(prev => ({ ...prev, [header]: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Todos" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all">Todos</SelectItem>
                          {getUniqueValues(header).map(value => (
                            <SelectItem key={value} value={value}>
                              {value}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 mt-4">
                  <Button variant="outline" onClick={() => setSelectedFilters({})}>
                    Limpiar Filtros
                  </Button>
                  <Button variant="outline" onClick={() => document.getElementById('quick-file-upload')?.click()}>
                    Cargar Nuevo Archivo
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    Gráfico de Barras
                  </CardTitle>
                  <Select value={chartColumn} onValueChange={setChartColumn}>
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona una columna" />
                    </SelectTrigger>
                    <SelectContent>
                      {headers.map(header => (
                        <SelectItem key={header} value={header}>
                          {header}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </CardHeader>
                <CardContent>
                  {chartColumn && (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={getChartData()}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Legend />
                        <Bar dataKey="value" fill="hsl(var(--primary))" name="Cantidad" />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Gráfico Circular</CardTitle>
                </CardHeader>
                <CardContent>
                  {chartColumn && (
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={getChartData()}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                          outerRadius={80}
                          fill="hsl(var(--primary))"
                          dataKey="value"
                        >
                          {getChartData().map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Data Table */}
            <Card>
              <CardHeader>
                <CardTitle>
                  Datos ({getFilteredData().length} registros)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="rounded-md border max-h-96 overflow-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {headers.map(header => (
                          <TableHead key={header}>{header}</TableHead>
                        ))}
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {getFilteredData().slice(0, 100).map((row, idx) => (
                        <TableRow key={idx}>
                          {headers.map(header => (
                            <TableCell key={header}>{row[header]?.toString() || "-"}</TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </div>
  );
};

export default QuickDashboard;
