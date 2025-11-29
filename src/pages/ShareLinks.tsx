import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { ArrowLeft, Copy, ExternalLink, Filter, Building2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface ShareLink {
  id: string;
  link_type: string;
  facultad_id: string | null;
  carrera_id: string | null;
  token: string;
  created_at: string;
  facultad_nombre?: string;
  carrera_nombre?: string;
}

interface Facultad {
  id: string;
  nombre: string;
  carreras: Carrera[];
}

interface Carrera {
  id: string;
  nombre: string;
  facultad_id: string;
}

const ShareLinks = () => {
  const { datasetId, versionId } = useParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [links, setLinks] = useState<ShareLink[]>([]);
  const [facultades, setFacultades] = useState<Facultad[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [versionId]);

  const loadData = async () => {
    try {
      // Cargar los datos de la versión para extraer facultades y carreras
      const { data: versionData, error: versionError } = await supabase
        .from("dataset_versions")
        .select("data")
        .eq("id", versionId)
        .single();

      if (versionError) throw versionError;

      const dataArray = versionData.data as any[];

      // Detectar columnas de facultad y carrera
      const sampleRow = dataArray[0] || {};
      const facultadCol = Object.keys(sampleRow).find(k => 
        k.toLowerCase().includes("facultad")
      ) || "";
      const carreraCol = Object.keys(sampleRow).find(k => 
        k.toLowerCase().includes("carrera")
      ) || "";

      // Extraer facultades únicas
      const facultadesMap = new Map<string, { id: string; nombre: string; carreras: any[] }>();

      dataArray.forEach(row => {
        const facNombre = row[facultadCol];
        const carNombre = row[carreraCol];

        if (facNombre && String(facNombre).trim()) {
          const facKey = String(facNombre).trim();
          
          if (!facultadesMap.has(facKey)) {
            facultadesMap.set(facKey, {
              id: facKey, // Usar nombre como ID temporal
              nombre: facKey,
              carreras: []
            });
          }

          if (carNombre && String(carNombre).trim()) {
            const carKey = String(carNombre).trim();
            const fac = facultadesMap.get(facKey)!;
            
            // Agregar carrera si no existe
            if (!fac.carreras.find(c => c.nombre === carKey)) {
              fac.carreras.push({
                id: carKey, // Usar nombre como ID temporal
                nombre: carKey,
                facultad_id: facKey
              });
            }
          }
        }
      });

      const facultadesList = Array.from(facultadesMap.values());
      setFacultades(facultadesList);

      // Cargar links existentes
      const { data: linksData, error: linksError } = await supabase
        .from("share_links")
        .select("*")
        .eq("version_id", versionId)
        .order("created_at", { ascending: false });

      if (linksError) throw linksError;

      // Enriquecer links con nombres de los datos reales
      const enrichedLinks = (linksData || []).map(link => {
        let facultad_nombre = null;
        let carrera_nombre = null;

        if (link.filters && typeof link.filters === 'object') {
          const filters = link.filters as Record<string, any>;
          facultad_nombre = filters[facultadCol] || null;
          carrera_nombre = filters[carreraCol] || null;
        }

        return {
          ...link,
          facultad_nombre: facultad_nombre || "Todas",
          carrera_nombre,
        };
      });

      setLinks(enrichedLinks);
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

  const generateToken = () => {
    return Math.random().toString(36).substring(2) + Date.now().toString(36);
  };

  const copyToClipboard = async (token: string) => {
    const url = `${window.location.origin}/public/${token}`;
    try {
      await navigator.clipboard.writeText(url);
      toast({
        title: "Link copiado",
        description: "El link ha sido copiado al portapapeles",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo copiar el link",
        variant: "destructive"
      });
    }
  };

  const generateFacultadLink = async (facultadNombre: string) => {
    try {
      const token = generateToken();
      
      // Obtener columna de facultad del primer registro
      const { data: versionData } = await supabase
        .from("dataset_versions")
        .select("data")
        .eq("id", versionId)
        .single();

      const dataArray = versionData?.data as any[];
      const sampleRow = dataArray?.[0] || {};
      const facultadCol = Object.keys(sampleRow).find(k => 
        k.toLowerCase().includes("facultad")
      ) || "Facultad";

      const filters: Record<string, string> = {
        [facultadCol]: facultadNombre
      };
      
      const { error } = await supabase
        .from("share_links")
        .insert({
          dataset_id: datasetId,
          version_id: versionId,
          link_type: "facultad",
          facultad_id: null,
          carrera_id: null,
          token,
          filters,
        });

      if (error) throw error;

      toast({
        title: "Link generado",
        description: `Link creado para ${facultadNombre}`,
      });

      loadData();
    } catch (error: any) {
      toast({
        title: "Error al generar link",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const generateCarreraLink = async (facultadNombre: string, carreraNombre: string) => {
    try {
      const token = generateToken();
      
      // Obtener columnas de facultad y carrera del primer registro
      const { data: versionData } = await supabase
        .from("dataset_versions")
        .select("data")
        .eq("id", versionId)
        .single();

      const dataArray = versionData?.data as any[];
      const sampleRow = dataArray?.[0] || {};
      const facultadCol = Object.keys(sampleRow).find(k => 
        k.toLowerCase().includes("facultad")
      ) || "Facultad";
      const carreraCol = Object.keys(sampleRow).find(k => 
        k.toLowerCase().includes("carrera")
      ) || "Carrera";

      const filters: Record<string, string> = {
        [facultadCol]: facultadNombre,
        [carreraCol]: carreraNombre
      };
      
      const { error } = await supabase
        .from("share_links")
        .insert({
          dataset_id: datasetId,
          version_id: versionId,
          link_type: "carrera",
          facultad_id: null,
          carrera_id: null,
          token,
          filters,
        });

      if (error) throw error;

      toast({
        title: "Link generado",
        description: `Link creado para ${carreraNombre}`,
      });

      loadData();
    } catch (error: any) {
      toast({
        title: "Error al generar link",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const generateQuickLink = async () => {
    try {
      const token = generateToken();
      
      const { error } = await supabase
        .from("share_links")
        .insert({
          dataset_id: datasetId,
          version_id: versionId,
          link_type: "quick",
          facultad_id: null,
          carrera_id: null,
          token,
        });

      if (error) throw error;

      toast({
        title: "Link interactivo generado",
        description: "Este link permite crear gráficos dinámicamente",
      });

      loadData();
    } catch (error: any) {
      toast({
        title: "Error al generar link",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-secondary flex items-center justify-center">
        <div className="text-primary-foreground text-xl">Cargando...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-secondary p-6">
      <div className="max-w-7xl mx-auto">
        <Button
          variant="ghost"
          onClick={() => navigate(`/datasets/${datasetId}/versions`)}
          className="mb-6 text-primary-foreground hover:bg-primary-foreground/10"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver a Versiones
        </Button>

        <div className="mb-8">
          <h1 className="text-4xl font-bold text-primary-foreground mb-2">
            Gestionar Links Compartibles
          </h1>
          <p className="text-primary-foreground/80">Crea y administra links para facultades y carreras</p>
        </div>

        {/* Link Interactivo */}
        <Card className="mb-8 border-0 shadow-elegant bg-accent/10">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Link Interactivo (Estilo Power BI)
            </CardTitle>
            <CardDescription>
              Genera un link donde los usuarios pueden crear gráficos dinámicamente seleccionando columnas
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button 
              onClick={generateQuickLink}
              className="bg-accent hover:bg-accent/90 text-accent-foreground"
            >
              <Filter className="mr-2 h-4 w-4" />
              Generar Link Interactivo
            </Button>
          </CardContent>
        </Card>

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
                  {links.map((link) => {
                    const url = `${window.location.origin}/public/${link.token}`;
                    return (
                      <TableRow key={link.id}>
                        <TableCell>
                          <Badge variant={link.link_type === "facultad" ? "default" : link.link_type === "carrera" ? "secondary" : "outline"}>
                            {link.link_type === "facultad" ? "Facultad" : link.link_type === "carrera" ? "Carrera" : "Interactivo"}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium">{link.facultad_nombre || "Todas"}</TableCell>
                        <TableCell>{link.carrera_nombre || "-"}</TableCell>
                        <TableCell>
                          <Input 
                            value={url} 
                            readOnly 
                            className="max-w-md"
                          />
                        </TableCell>
                        <TableCell>{new Date(link.created_at).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => copyToClipboard(link.token)}
                            >
                              <Copy className="h-4 w-4" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => window.open(`/public/${link.token}`, "_blank")}
                            >
                              <ExternalLink className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Generar Nuevos Links por Facultad */}
        <Card className="border-0 shadow-elegant">
          <CardHeader>
            <CardTitle>Generar Links por Facultad y Carrera</CardTitle>
            <CardDescription>Crea links específicos con datos pre-filtrados</CardDescription>
          </CardHeader>
          <CardContent>
            {facultades.length === 0 ? (
              <p className="text-muted-foreground">No hay facultades disponibles. Primero debes agregar facultades y carreras a la base de datos.</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {facultades.map((fac) => (
                  <Card key={fac.id} className="border-2 border-border">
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
                      
                      {fac.carreras.length > 0 && (
                        <div className="space-y-2">
                          <p className="text-sm font-semibold text-muted-foreground">Carreras:</p>
                          {fac.carreras.map((carrera) => (
                            <Button
                              key={carrera.id}
                              onClick={() => generateCarreraLink(fac.nombre, carrera.nombre)}
                              variant="ghost"
                              size="sm"
                              className="w-full justify-start"
                            >
                              {carrera.nombre}
                            </Button>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default ShareLinks;
