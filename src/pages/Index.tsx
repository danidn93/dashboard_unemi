import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { BarChart3, Database, FileSpreadsheet } from "lucide-react";

const Index = () => {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-secondary flex items-center justify-center p-6">
      <div className="max-w-4xl mx-auto text-center space-y-8">
        <div className="space-y-4">
          <h1 className="text-5xl md:text-6xl font-bold text-primary-foreground mb-4">
            Sistema de Evaluación
          </h1>
          <p className="text-xl text-primary-foreground/90 max-w-2xl mx-auto">
            Gestiona datasets de evaluación institucional y genera dashboards interactivos con análisis
            detallado por facultades y carreras
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-6 mt-12">
          <div className="bg-card p-6 rounded-xl shadow-elegant hover:shadow-xl transition-all">
            <Database className="h-12 w-12 text-accent mx-auto mb-4" />
            <h3 className="font-bold text-lg mb-2">Datasets</h3>
            <p className="text-sm text-muted-foreground">
              Organiza tus datos de evaluación en datasets versionados
            </p>
          </div>

          <div className="bg-card p-6 rounded-xl shadow-elegant hover:shadow-xl transition-all">
            <FileSpreadsheet className="h-12 w-12 text-accent mx-auto mb-4" />
            <h3 className="font-bold text-lg mb-2">Importación Wizard</h3>
            <p className="text-sm text-muted-foreground">
              Sube archivos Excel/CSV con asistente paso a paso
            </p>
          </div>

          <div className="bg-card p-6 rounded-xl shadow-elegant hover:shadow-xl transition-all">
            <BarChart3 className="h-12 w-12 text-accent mx-auto mb-4" />
            <h3 className="font-bold text-lg mb-2">Dashboards</h3>
            <p className="text-sm text-muted-foreground">
              Visualiza análisis completos con gráficos interactivos
            </p>
          </div>
        </div>

        <Button
          onClick={() => navigate("/datasets")}
          size="lg"
          className="bg-accent hover:bg-accent/90 text-accent-foreground text-lg px-8 py-6 shadow-glow hover:scale-105 transition-all"
        >
          Comenzar
        </Button>
      </div>
    </div>
  );
};

export default Index;
