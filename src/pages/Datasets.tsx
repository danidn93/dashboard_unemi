import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, FolderOpen, Calendar } from "lucide-react";

interface Dataset {
  id: string;
  name: string;
  slug: string;
  versionsCount: number;
  createdAt: string;
  lastModified: string;
}

const Datasets = () => {
  const navigate = useNavigate();
  const [datasets] = useState<Dataset[]>([
    {
      id: "1",
      name: "Evaluación Institucional 2024",
      slug: "evaluacion-2024",
      versionsCount: 3,
      createdAt: "2024-01-15",
      lastModified: "2024-03-20",
    },
  ]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-secondary p-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-4xl font-bold text-primary-foreground mb-2">Datasets</h1>
            <p className="text-primary-foreground/80">Gestiona tus datasets de evaluación institucional</p>
          </div>
          <Button
            onClick={() => navigate("/datasets/create")}
            size="lg"
            className="bg-accent hover:bg-accent/90 text-accent-foreground shadow-lg hover:shadow-xl transition-all"
          >
            <Plus className="mr-2 h-5 w-5" />
            Crear Dataset
          </Button>
        </div>

        {datasets.length === 0 ? (
          <Card className="border-0 shadow-elegant">
            <CardContent className="flex flex-col items-center justify-center py-16">
              <FolderOpen className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-xl font-semibold mb-2">No hay datasets</h3>
              <p className="text-muted-foreground mb-6">Comienza creando tu primer dataset</p>
              <Button onClick={() => navigate("/datasets/create")} className="bg-accent hover:bg-accent/90">
                <Plus className="mr-2 h-4 w-4" />
                Crear Dataset
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {datasets.map((dataset) => (
              <Card
                key={dataset.id}
                className="border-0 shadow-elegant hover:shadow-xl transition-all cursor-pointer group"
                onClick={() => navigate(`/datasets/${dataset.id}/versions`)}
              >
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 group-hover:text-accent transition-colors">
                    <FolderOpen className="h-5 w-5" />
                    {dataset.name}
                  </CardTitle>
                  <CardDescription className="font-mono text-xs">/{dataset.slug}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Versiones:</span>
                      <span className="font-semibold bg-accent/10 text-accent px-3 py-1 rounded-full">
                        {dataset.versionsCount}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Calendar className="h-3 w-3" />
                      <span>Modificado: {new Date(dataset.lastModified).toLocaleDateString()}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Datasets;
