import { useParams, Link } from "react-router-dom";
import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Copy, ExternalLink, Filter, Building2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

// Mock data - esto vendría de la base de datos
const mockLinks = [
  {
    id: "1",
    type: "facultad",
    facultad: "Facultad de Ingeniería",
    carrera: null,
    url: "https://app.com/d/abc123-fac-ingenieria",
    createdAt: "2024-01-15",
  },
  {
    id: "2",
    type: "carrera",
    facultad: "Facultad de Ingeniería",
    carrera: "Software",
    url: "https://app.com/d/def456-car-software",
    createdAt: "2024-01-15",
  },
  {
    id: "3",
    type: "facultad",
    facultad: "Facultad de Educación",
    carrera: null,
    url: "https://app.com/d/ghi789-fac-educacion",
    createdAt: "2024-01-16",
  },
  {
    id: "4",
    type: "carrera",
    facultad: "Facultad de Educación",
    carrera: "Educación Presencial",
    url: "https://app.com/d/jkl012-car-edu-pres",
    createdAt: "2024-01-16",
  },
];

const mockFacultades = [
  {
    nombre: "Facultad de Ingeniería",
    carreras: ["Industrial", "Software", "Alimentos", "Ambiental"]
  },
  {
    nombre: "Facultad de Educación",
    carreras: ["Educación Presencial", "Educación en Línea"]
  },
];

const ShareLinks = () => {
  const { datasetId, versionId } = useParams();
  const { toast } = useToast();
  const [generatedLinks, setGeneratedLinks] = useState(mockLinks);
  const [showFilters, setShowFilters] = useState(false);

  const copyToClipboard = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast({
        title: "Link copiado",
        description: "El link ha sido copiado al portapapeles",
      });
    } catch (error) {
      // Fallback para cuando clipboard no está disponible
      const textArea = document.createElement("textarea");
      textArea.value = url;
      textArea.style.position = "fixed";
      textArea.style.left = "-999999px";
      document.body.appendChild(textArea);
      textArea.select();
      try {
        document.execCommand('copy');
        toast({
          title: "Link copiado",
          description: "El link ha sido copiado al portapapeles",
        });
      } catch (err) {
        toast({
          title: "Error",
          description: "No se pudo copiar el link",
          variant: "destructive"
        });
      }
      document.body.removeChild(textArea);
    }
  };

  const generateFacultadLink = (facultad: string) => {
    const slug = facultad.toLowerCase().replace(/\s+/g, "-");
    const newLink = {
      id: Date.now().toString(),
      type: "facultad" as const,
      facultad,
      carrera: null,
      url: `https://app.com/d/${Math.random().toString(36).substr(2, 9)}-${slug}`,
      createdAt: new Date().toISOString().split("T")[0],
    };
    setGeneratedLinks([...generatedLinks, newLink]);
    toast({
      title: "Link generado",
      description: `Link creado para ${facultad}`,
    });
  };

  const generateCarreraLink = (facultad: string, carrera: string) => {
    const slug = `${facultad}-${carrera}`.toLowerCase().replace(/\s+/g, "-");
    const newLink = {
      id: Date.now().toString(),
      type: "carrera" as const,
      facultad,
      carrera,
      url: `https://app.com/d/${Math.random().toString(36).substr(2, 9)}-${slug}`,
      createdAt: new Date().toISOString().split("T")[0],
    };
    setGeneratedLinks([...generatedLinks, newLink]);
    toast({
      title: "Link generado",
      description: `Link creado para ${carrera}`,
    });
  };

  const generateInteractiveLink = () => {
    const newLink = {
      id: Date.now().toString(),
      type: "interactive" as const,
      facultad: "Todas",
      carrera: null,
      url: `https://app.com/d/${Math.random().toString(36).substr(2, 9)}-interactive`,
      createdAt: new Date().toISOString().split("T")[0],
    };
    toast({
      title: "Link interactivo generado",
      description: "Este link permite filtros dinámicos como Power BI",
    });
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-secondary p-6">
      <div className="max-w-7xl mx-auto">
        <Link to={`/datasets/${datasetId}/versions/${versionId}/dashboard`}>
          <Button variant="ghost" className="mb-6 text-primary-foreground hover:bg-primary-foreground/10">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver al Dashboard
          </Button>
        </Link>

        <div className="mb-8">
          <h1 className="text-4xl font-bold text-primary-foreground mb-2">
            Gestionar Links Compartibles
          </h1>
          <p className="text-primary-foreground/80">Crea y administra links para facultades y carreras</p>
        </div>

        {/* Links Existentes */}
        <Card className="mb-8 border-0 shadow-elegant">
          <CardHeader>
            <CardTitle>Links Generados</CardTitle>
            <CardDescription>Links compartibles existentes para esta versión</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Tipo</TableHead>
                    <TableHead>Facultad</TableHead>
                    <TableHead>Carrera</TableHead>
                    <TableHead>URL</TableHead>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Acciones</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {generatedLinks.map((link) => (
                    <TableRow key={link.id}>
                      <TableCell>
                        <Badge variant={link.type === "facultad" ? "default" : "secondary"}>
                          {link.type === "facultad" ? "Facultad" : "Carrera"}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-medium">{link.facultad}</TableCell>
                      <TableCell>{link.carrera || "-"}</TableCell>
                      <TableCell>
                        <Input 
                          value={link.url} 
                          readOnly 
                          className="max-w-md"
                        />
                      </TableCell>
                      <TableCell>{new Date(link.createdAt).toLocaleDateString()}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => copyToClipboard(link.url)}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => window.open(link.url, "_blank")}
                          >
                            <ExternalLink className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Generar Link Interactivo */}
        <Card className="mb-8 border-0 shadow-elegant bg-accent/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Link Interactivo (Estilo Power BI)
            </CardTitle>
            <CardDescription>
              Genera un link con filtros dinámicos donde los usuarios pueden seleccionar facultad, carrera y criterios
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={generateInteractiveLink}
              className="bg-accent hover:bg-accent/90 text-accent-foreground"
            >
              <Filter className="mr-2 h-4 w-4" />
              Generar Link Interactivo
            </Button>
          </CardContent>
        </Card>

        {/* Generar Nuevos Links por Facultad */}
        <Card className="mb-8 border-0 shadow-elegant">
          <CardHeader>
            <CardTitle>Generar Links por Facultad</CardTitle>
            <CardDescription>Crea links específicos para cada facultad</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {mockFacultades.map((fac, idx) => (
                <Card key={idx} className="border-2 border-border">
                  <CardHeader className="pb-3">
                    <CardTitle className="text-lg flex items-center gap-2">
                      <Building2 className="h-5 w-5" />
                      {fac.nombre}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <Button
                      onClick={() => generateFacultadLink(fac.nombre)}
                      variant="outline"
                      className="w-full"
                    >
                      Generar Link de Facultad
                    </Button>
                    
                    <div className="space-y-2">
                      <p className="text-sm font-semibold text-muted-foreground">Carreras:</p>
                      {fac.carreras.map((carrera, cidx) => (
                        <Button
                          key={cidx}
                          onClick={() => generateCarreraLink(fac.nombre, carrera)}
                          variant="ghost"
                          size="sm"
                          className="w-full justify-start"
                        >
                          {carrera}
                        </Button>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Información sobre tipos de links */}
        <Card className="border-0 shadow-elegant">
          <CardHeader>
            <CardTitle>Tipos de Links</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <h4 className="font-semibold mb-2">🎯 Link de Facultad</h4>
              <p className="text-sm text-muted-foreground">
                Muestra el dashboard completo de una facultad específica con todas sus carreras. 
                Los usuarios pueden filtrar por carrera dentro del dashboard.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-2">📊 Link de Carrera</h4>
              <p className="text-sm text-muted-foreground">
                Muestra solo el dashboard de una carrera específica. No incluye filtros adicionales 
                ya que es el nivel más bajo de detalle.
              </p>
            </div>
            <div>
              <h4 className="font-semibold mb-2">🔍 Link Interactivo (Power BI Style)</h4>
              <p className="text-sm text-muted-foreground">
                Permite a los usuarios crear sus propios dashboards con filtros dinámicos. 
                Pueden seleccionar facultades, carreras, y criterios específicos para crear 
                visualizaciones personalizadas.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ShareLinks;
