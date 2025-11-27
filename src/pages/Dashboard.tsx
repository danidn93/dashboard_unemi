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
