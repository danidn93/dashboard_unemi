import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
<<<<<<< HEAD
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Plus, FileText, ExternalLink, Share2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/sonner";
=======
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Plus, FileText, ExternalLink, Share2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada

interface Version {
  id: string;
  version_number: number;
  file_path: string;
<<<<<<< HEAD
  created_at: string;
  total_rows: number | null;
=======
  data: any;
  created_at: string;
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada
}

const DatasetVersions = () => {
  const navigate = useNavigate();
  const { datasetId } = useParams();
<<<<<<< HEAD

=======
  const { toast } = useToast();
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada
  const [versions, setVersions] = useState<Version[]>([]);
  const [datasetName, setDatasetName] = useState("");
  const [loading, setLoading] = useState(true);

<<<<<<< HEAD
  // -----------------------------
  // Cargar dataset + versiones
  // -----------------------------
  useEffect(() => {
    if (!datasetId) return;
=======
  useEffect(() => {
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada
    loadVersions();
  }, [datasetId]);

  const loadVersions = async () => {
    try {
<<<<<<< HEAD
      setLoading(true);

      // --------------------
      // Obtener nombre dataset
      // --------------------
=======
      // Cargar información del dataset
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada
      const { data: datasetData, error: datasetError } = await supabase
        .from("datasets")
        .select("nombre")
        .eq("id", datasetId)
        .single();

      if (datasetError) throw datasetError;
      setDatasetName(datasetData.nombre);

<<<<<<< HEAD
      // --------------------
      // Obtener versiones
      // --------------------
=======
      // Cargar versiones
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada
      const { data: versionsData, error: versionsError } = await supabase
        .from("dataset_versions")
        .select("*")
        .eq("dataset_id", datasetId)
        .order("version_number", { ascending: false });

      if (versionsError) throw versionsError;

      setVersions(versionsData || []);
    } catch (error: any) {
<<<<<<< HEAD
      toast.error(error.message || "Error al cargar versiones");
=======
      toast({
        title: "Error al cargar versiones",
        description: error.message,
        variant: "destructive",
      });
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada
    } finally {
      setLoading(false);
    }
  };

<<<<<<< HEAD
  // -----------------------------
  // Pantalla de carga
  // -----------------------------
=======
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-secondary flex items-center justify-center">
        <div className="text-primary-foreground text-xl">Cargando versiones...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-secondary p-6">
      <div className="max-w-7xl mx-auto">
<<<<<<< HEAD

        {/* Volver */}
=======
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada
        <Button
          variant="ghost"
          onClick={() => navigate("/datasets")}
          className="mb-6 text-primary-foreground hover:bg-primary-foreground/10"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver a Datasets
        </Button>

<<<<<<< HEAD
        {/* Cabecera */}
=======
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-primary-foreground mb-2">
              Versiones del Dataset
            </h1>
            <p className="text-primary-foreground/80">{datasetName}</p>
          </div>
<<<<<<< HEAD

=======
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada
          <Button
            onClick={() => navigate(`/datasets/${datasetId}/versions/create`)}
            size="lg"
            className="bg-accent hover:bg-accent/90 text-accent-foreground shadow-lg hover:shadow-xl transition-all"
          >
            <Plus className="mr-2 h-5 w-5" />
            Nueva Versión
          </Button>
        </div>

<<<<<<< HEAD
        {/* Lista de versiones */}
        <div className="space-y-4">
          {versions.map((version) => {
            const recordsCount = version.total_rows ?? 0;

            return (
              <Card
                key={version.id}
                className="border-0 shadow-elegant hover:shadow-xl transition-all"
              >
=======
        <div className="space-y-4">
          {versions.map((version) => {
            const recordsCount = Array.isArray(version.data) ? version.data.length : 0;
            return (
              <Card key={version.id} className="border-0 shadow-elegant hover:shadow-xl transition-all">
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada
                <CardHeader>
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="flex items-center gap-3">
<<<<<<< HEAD
                        <span className="text-2xl font-bold text-accent">
                          v{version.version_number}
                        </span>
                        <Badge className="bg-success">Lista</Badge>
                      </CardTitle>

=======
                        <span className="text-2xl font-bold text-accent">v{version.version_number}</span>
                        <Badge className="bg-success">Lista</Badge>
                      </CardTitle>
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada
                      <CardDescription className="flex items-center gap-2 mt-2">
                        <FileText className="h-4 w-4" />
                        {version.file_path}
                      </CardDescription>
                    </div>
<<<<<<< HEAD

                    <div className="flex gap-2">
                      <Button
                        onClick={() =>
                          navigate(
                            `/datasets/${datasetId}/versions/${version.id}/dashboard?versionId=${version.id}`
                          )
                        }
=======
                    <div className="flex gap-2">
                      <Button
                        onClick={() => navigate(`/datasets/${datasetId}/versions/${version.id}/dashboard`)}
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada
                        className="bg-secondary hover:bg-secondary/90"
                      >
                        <ExternalLink className="mr-2 h-4 w-4" />
                        Ver Dashboard
                      </Button>
<<<<<<< HEAD

                      <Button
                        onClick={() =>
                          navigate(
                            `/datasets/${datasetId}/versions/${version.id}/share-links`
                          )
                        }
=======
                      <Button
                        onClick={() => navigate(`/datasets/${datasetId}/versions/${version.id}/share-links`)}
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada
                        variant="outline"
                        className="border-accent text-accent hover:bg-accent/10"
                      >
                        <Share2 className="mr-2 h-4 w-4" />
                        Links
                      </Button>
                    </div>
                  </div>
                </CardHeader>
<<<<<<< HEAD

                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">

                    <div>
                      <span className="text-muted-foreground">Registros:</span>
                      <p className="font-semibold text-lg">
                        {recordsCount.toLocaleString()}
                      </p>
                    </div>

                    <div>
                      <span className="text-muted-foreground">
                        Fecha de creación:
                      </span>
=======
                <CardContent>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                    <div>
                      <span className="text-muted-foreground">Registros:</span>
                      <p className="font-semibold text-lg">{recordsCount.toLocaleString()}</p>
                    </div>
                    <div>
                      <span className="text-muted-foreground">Fecha de creación:</span>
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada
                      <p className="font-semibold">
                        {new Date(version.created_at).toLocaleDateString()}
                      </p>
                    </div>
<<<<<<< HEAD

=======
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada
                    <div>
                      <span className="text-muted-foreground">Estado:</span>
                      <p className="font-semibold capitalize">Lista</p>
                    </div>
<<<<<<< HEAD

=======
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

<<<<<<< HEAD
        {/* Cuando no hay versiones */}
        {versions.length === 0 && (
          <Card className="border-0 shadow-elegant mt-10">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <FileText className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold mb-2">No hay versiones</h3>
              <p className="text-muted-foreground mb-6">
                Comienza creando tu primera versión
              </p>
              <Button
                onClick={() =>
                  navigate(`/datasets/${datasetId}/versions/create`)
                }
=======
        {versions.length === 0 && (
          <Card className="border-0 shadow-elegant">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <FileText className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold mb-2">No hay versiones</h3>
              <p className="text-muted-foreground mb-6">Comienza creando tu primera versión</p>
              <Button
                onClick={() => navigate(`/datasets/${datasetId}/versions/create`)}
>>>>>>> 20f347d6bf4a2bc89fc1bb812bdf4c6aae84fada
                className="bg-accent hover:bg-accent/90"
              >
                <Plus className="mr-2 h-4 w-4" />
                Nueva Versión
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
};

export default DatasetVersions;
