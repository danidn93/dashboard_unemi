import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const CreateDataset = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");

  const generateSlug = (text: string) => {
    return text
      .toLowerCase()
      .replace(/[^\w\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .trim();
  };

  const handleNameChange = (value: string) => {
    setName(value);
    if (!slug || slug === generateSlug(name)) {
      setSlug(generateSlug(value));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim()) {
      toast({
        title: "Error",
        description: "El nombre es requerido",
        variant: "destructive",
      });
      return;
    }

    if (!slug.trim()) {
      toast({
        title: "Error",
        description: "El slug es requerido",
        variant: "destructive",
      });
      return;
    }

    toast({
      title: "Dataset creado",
      description: "El dataset ha sido creado exitosamente",
    });

    navigate("/datasets");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary via-primary to-secondary p-6">
      <div className="max-w-3xl mx-auto">
        <Button
          variant="ghost"
          onClick={() => navigate("/datasets")}
          className="mb-6 text-primary-foreground hover:bg-primary-foreground/10"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          Volver a Datasets
        </Button>

        <Card className="border-0 shadow-elegant">
          <CardHeader>
            <CardTitle className="text-2xl">Crear Nuevo Dataset</CardTitle>
            <CardDescription>
              Define el nombre y slug para tu nuevo dataset de evaluación
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="name">Nombre del Dataset</Label>
                <Input
                  id="name"
                  placeholder="Ej: Evaluación Institucional 2024"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="text-base"
                />
                <p className="text-xs text-muted-foreground">
                  Este nombre se mostrará en la lista de datasets
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="slug">Slug</Label>
                <Input
                  id="slug"
                  placeholder="evaluacion-2024"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className="font-mono text-base"
                />
                <p className="text-xs text-muted-foreground">
                  URL amigable para compartir (solo letras minúsculas, números y guiones)
                </p>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => navigate("/datasets")}
                  className="flex-1"
                >
                  Cancelar
                </Button>
                <Button type="submit" className="flex-1 bg-accent hover:bg-accent/90">
                  Crear Dataset
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default CreateDataset;
