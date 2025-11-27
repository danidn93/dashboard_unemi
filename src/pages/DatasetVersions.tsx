import { useNavigate, useParams } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ArrowLeft, Plus, FileText, ExternalLink, Share2 } from "lucide-react";

interface Version {
  id: string;
  version: string;
  fileName: string;
  status: "processing" | "ready" | "error";
  createdAt: string;
  recordsCount: number;
}

const DatasetVersions = () => {
  const navigate = useNavigate();
  const { datasetId } = useParams();

  const versions: Version[] = [
    {
      id: "1",
      version: "1.0",
      fileName: "evaluacion_2024_q1.xlsx",
      status: "ready",
      createdAt: "2024-01-15",
      recordsCount: 1250,
    },
    {
      id: "2",
      version: "1.1",
      fileName: "evaluacion_2024_q1_update.csv",
      status: "ready",
      createdAt: "2024-02-10",
      recordsCount: 1280,
    },
  ];

  const getStatusBadge = (status: Version["status"]) => {
    switch (status) {
      case "ready":
        return <Badge className="bg-success">Lista</Badge>;
      case "processing":
        return <Badge className="bg-warning">Procesando</Badge>;
      case "error":
        return <Badge variant="destructive">Error</Badge>;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-secondary p-6">
      <div className="max-w-7xl mx-auto">
        <Button
          variant="ghost"
          onClick={() => navigate("/datasets")}
          className="mb-6 text-primary-foreground hover:bg-primary-foreground/10"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver a Datasets
        </Button>

        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-primary-foreground mb-2">
              Versiones del Dataset
            </h1>
            <p className="text-primary-foreground/80">Evaluación Institucional 2024</p>
          </div>
          <Button
            onClick={() => navigate(`/datasets/${datasetId}/versions/create`)}
            size="lg"
            className="bg-accent hover:bg-accent/90 text-accent-foreground shadow-lg hover:shadow-xl transition-all"
          >
            <Plus className="mr-2 h-5 w-5" />
            Nueva Versión
          </Button>
        </div>

        <div className="space-y-4">
          {versions.map((version) => (
            <Card key={version.id} className="border-0 shadow-elegant hover:shadow-xl transition-all">
              <CardHeader>
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="flex items-center gap-3">
                      <span className="text-2xl font-bold text-accent">v{version.version}</span>
                      {getStatusBadge(version.status)}
                    </CardTitle>
                    <CardDescription className="flex items-center gap-2 mt-2">
                      <FileText className="h-4 w-4" />
                      {version.fileName}
                    </CardDescription>
                  </div>
                  {version.status === "ready" && (
                    <div className="flex gap-2">
                      <Button
                        onClick={() => navigate(`/datasets/${datasetId}/versions/${version.id}/dashboard`)}
                        className="bg-secondary hover:bg-secondary/90"
                      >
                        <ExternalLink className="mr-2 h-4 w-4" />
                        Ver Dashboard
                      </Button>
                      <Button
                        onClick={() => navigate(`/datasets/${datasetId}/versions/${version.id}/share-links`)}
                        variant="outline"
                        className="border-accent text-accent hover:bg-accent/10"
                      >
                        <Share2 className="mr-2 h-4 w-4" />
                        Links
                      </Button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Registros:</span>
                    <p className="font-semibold text-lg">{version.recordsCount.toLocaleString()}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Fecha de creación:</span>
                    <p className="font-semibold">
                      {new Date(version.createdAt).toLocaleDateString()}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Estado:</span>
                    <p className="font-semibold capitalize">{version.status}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {versions.length === 0 && (
          <Card className="border-0 shadow-elegant">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <FileText className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold mb-2">No hay versiones</h3>
              <p className="text-muted-foreground mb-6">Comienza creando tu primera versión</p>
              <Button
                onClick={() => navigate(`/datasets/${datasetId}/versions/create`)}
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
