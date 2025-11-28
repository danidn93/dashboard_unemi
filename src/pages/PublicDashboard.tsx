import { useParams } from "react-router-dom";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar } from "recharts";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Download, FileImage } from "lucide-react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { useToast } from "@/hooks/use-toast";

const PublicDashboard = () => {
  const { shareId } = useParams();
  const { toast } = useToast();

  // Mock data - esto se reemplazará con datos reales del backend
  const mockData = {
    type: "facultad", // o "carrera" o "interactive"
    facultad: "Facultad de Ingeniería",
    carrera: null,
    version: "1.0",
    criteriaData: [
      { name: "Infraestructura", value: 85 },
      { name: "Docentes", value: 90 },
      { name: "Currículo", value: 78 },
      { name: "Investigación", value: 82 },
      { name: "Recursos", value: 88 },
    ],
    comparisonData: [
      { carrera: "Ing. Civil", infraestructura: 85, docentes: 90, curriculo: 78 },
      { carrera: "Ing. Sistemas", infraestructura: 88, docentes: 92, curriculo: 85 },
      { carrera: "Ing. Industrial", infraestructura: 82, docentes: 87, curriculo: 80 },
      { carrera: "Ing. Eléctrica", infraestructura: 86, docentes: 89, curriculo: 82 },
    ],
    detailedData: [
      { carrera: "Ing. Civil", promedio: 84.3, nivel: "Bueno" },
      { carrera: "Ing. Sistemas", promedio: 88.3, nivel: "Muy Bueno" },
      { carrera: "Ing. Industrial", promedio: 83.0, nivel: "Bueno" },
      { carrera: "Ing. Eléctrica", promedio: 85.7, nivel: "Bueno" },
    ],
  };

  const exportChartAsImage = async (chartId: string) => {
    const element = document.getElementById(chartId);
    if (!element) return;

    try {
      const canvas = await html2canvas(element);
      const link = document.createElement("a");
      link.download = `${chartId}.png`;
      link.href = canvas.toDataURL();
      link.click();
      toast({ title: "Exportado", description: "Gráfico exportado como imagen" });
    } catch (error) {
      toast({ title: "Error", description: "No se pudo exportar la imagen", variant: "destructive" });
    }
  };

  const exportChartAsPDF = async (chartId: string) => {
    const element = document.getElementById(chartId);
    if (!element) return;

    try {
      const canvas = await html2canvas(element);
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: canvas.width > canvas.height ? "landscape" : "portrait",
        unit: "px",
        format: [canvas.width, canvas.height]
      });
      pdf.addImage(imgData, "PNG", 0, 0, canvas.width, canvas.height);
      pdf.save(`${chartId}.pdf`);
      toast({ title: "Exportado", description: "Gráfico exportado como PDF" });
    } catch (error) {
      toast({ title: "Error", description: "No se pudo exportar el PDF", variant: "destructive" });
    }
  };

  const getLevelBadge = (nivel: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      "Excelente": "default",
      "Muy Bueno": "secondary",
      "Bueno": "outline",
      "Regular": "destructive",
    };
    return <Badge variant={variants[nivel] || "outline"}>{nivel}</Badge>;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-secondary p-6">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center text-primary-foreground">
          <h1 className="text-4xl font-bold mb-2">{mockData.facultad}</h1>
          {mockData.carrera && <h2 className="text-2xl mb-2">{mockData.carrera}</h2>}
          <p className="text-primary-foreground/80">Dashboard de Evaluación - Versión {mockData.version}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Gráfico de Barras */}
          <Card id="chart-bar" className="border-0 shadow-elegant">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Promedios por Carrera</CardTitle>
                <div className="flex gap-2">
                  <Button size="icon" variant="ghost" onClick={() => exportChartAsImage("chart-bar")}>
                    <FileImage className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => exportChartAsPDF("chart-bar")}>
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={mockData.comparisonData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="carrera" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="infraestructura" fill="hsl(var(--primary))" name="Infraestructura" />
                  <Bar dataKey="docentes" fill="hsl(var(--accent))" name="Docentes" />
                  <Bar dataKey="curriculo" fill="hsl(var(--secondary))" name="Currículo" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Gráfico de Radar */}
          <Card id="chart-radar" className="border-0 shadow-elegant">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Evaluación por Criterios</CardTitle>
                <div className="flex gap-2">
                  <Button size="icon" variant="ghost" onClick={() => exportChartAsImage("chart-radar")}>
                    <FileImage className="h-4 w-4" />
                  </Button>
                  <Button size="icon" variant="ghost" onClick={() => exportChartAsPDF("chart-radar")}>
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <RadarChart data={mockData.criteriaData}>
                  <PolarGrid />
                  <PolarAngleAxis dataKey="name" />
                  <PolarRadiusAxis angle={90} domain={[0, 100]} />
                  <Radar name="Puntuación" dataKey="value" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.6} />
                  <Tooltip />
                </RadarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Tabla de Resultados Detallados */}
        <Card className="border-0 shadow-elegant">
          <CardHeader>
            <CardTitle>Resultados Detallados</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow className="bg-primary">
                  <TableHead className="text-primary-foreground font-bold">Carrera</TableHead>
                  <TableHead className="text-primary-foreground font-bold">Promedio General</TableHead>
                  <TableHead className="text-primary-foreground font-bold">Nivel de Acreditación</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {mockData.detailedData.map((row, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium">{row.carrera}</TableCell>
                    <TableCell>{row.promedio.toFixed(1)}</TableCell>
                    <TableCell>{getLevelBadge(row.nivel)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center text-primary-foreground/60 text-sm">
          <p>Dashboard generado automáticamente - Link compartible: {shareId}</p>
        </div>
      </div>
    </div>
  );
};

export default PublicDashboard;
