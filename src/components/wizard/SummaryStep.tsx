import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Check, FileText, Columns, Target } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import type { WizardData } from "@/pages/CreateVersion";
import ConfirmationModal from "./ConfirmationModal";

interface SummaryStepProps {
  wizardData: WizardData;
  onBack: () => void;
  datasetId: string;
}

const SummaryStep = ({ wizardData, onBack, datasetId }: SummaryStepProps) => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [showModal, setShowModal] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleCreate = async () => {
    setIsProcessing(true);
    
    try {
      // Convertir parsedData a formato de objetos con headers
      const headers = wizardData.headers;
      const dataObjects = (wizardData.parsedData || []).map(row => {
        const obj: Record<string, any> = {};
        headers.forEach((header, index) => {
          obj[header] = row[index];
        });
        return obj;
      });

      // Extraer facultades y carreras únicas de los datos
      const facultadesUnicas = new Set<string>();
      const carrerasPorFacultad: Record<string, Set<string>> = {};

      dataObjects.forEach(row => {
        const facultad = row[wizardData.facultadColumn];
        const carrera = row[wizardData.carreraColumn];

        if (facultad && String(facultad).trim()) {
          const facNombre = String(facultad).trim();
          facultadesUnicas.add(facNombre);

          if (carrera && String(carrera).trim()) {
            const carNombre = String(carrera).trim();
            if (!carrerasPorFacultad[facNombre]) {
              carrerasPorFacultad[facNombre] = new Set();
            }
            carrerasPorFacultad[facNombre].add(carNombre);
          }
        }
      });

      // Insertar o actualizar facultades
      const facultadIds: Record<string, string> = {};
      
      for (const facNombre of Array.from(facultadesUnicas)) {
        // Verificar si ya existe
        const { data: existingFac } = await supabase
          .from("facultades")
          .select("id")
          .eq("nombre", facNombre)
          .single();

        if (existingFac) {
          facultadIds[facNombre] = existingFac.id;
        } else {
          // Insertar nueva facultad
          const { data: newFac, error: facError } = await supabase
            .from("facultades")
            .insert({ nombre: facNombre })
            .select("id")
            .single();

          if (facError) throw facError;
          if (newFac) {
            facultadIds[facNombre] = newFac.id;
          }
        }
      }

      // Insertar carreras
      for (const [facNombre, carreras] of Object.entries(carrerasPorFacultad)) {
        const facultadId = facultadIds[facNombre];
        if (!facultadId) continue;

        for (const carNombre of Array.from(carreras)) {
          // Verificar si ya existe
          const { data: existingCar } = await supabase
            .from("carreras")
            .select("id")
            .eq("nombre", carNombre)
            .eq("facultad_id", facultadId)
            .single();

          if (!existingCar) {
            // Insertar nueva carrera
            const { error: carError } = await supabase
              .from("carreras")
              .insert({
                facultad_id: facultadId,
                nombre: carNombre,
              });

            if (carError) {
              console.error("Error insertando carrera:", carError);
            }
          }
        }
      }

      // Obtener el número de versión más alto actual
      const { data: existingVersions, error: versionError } = await supabase
        .from("dataset_versions")
        .select("version_number")
        .eq("dataset_id", datasetId)
        .order("version_number", { ascending: false })
        .limit(1);

      if (versionError) throw versionError;

      const nextVersionNumber = existingVersions && existingVersions.length > 0 
        ? existingVersions[0].version_number + 1 
        : 1;

      // Crear la nueva versión
      const { data: newVersion, error: insertError } = await supabase
        .from("dataset_versions")
        .insert({
          dataset_id: datasetId,
          version_number: nextVersionNumber,
          file_path: wizardData.file?.name || "archivo.xlsx",
          data: dataObjects,
          comentarios_column: wizardData.comentariosColumn,
        })
        .select()
        .single();

      if (insertError) throw insertError;

      // Analizar comentarios después de crear la versión
      if (newVersion && wizardData.comentariosColumn) {
        try {
          await supabase.functions.invoke('analizar-comentarios', {
            body: { versionId: newVersion.id }
          });
        } catch (aiError) {
          console.error('Error al analizar comentarios:', aiError);
          // No bloqueamos la creación si falla el análisis
        }
      }

      toast({
        title: "Versión creada exitosamente",
        description: `Versión ${nextVersionNumber} con ${dataObjects.length} registros, ${facultadesUnicas.size} facultades y ${Object.values(carrerasPorFacultad).reduce((sum, set) => sum + set.size, 0)} carreras`,
      });

      navigate(`/datasets/${datasetId}/versions`);
    } catch (error: any) {
      toast({
        title: "Error al crear versión",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h2 className="text-2xl font-bold mb-2">Resumen de la Configuración</h2>
        <p className="text-muted-foreground">
          Revisa la información antes de crear la versión
        </p>
      </div>

      <div className="grid gap-4 max-w-3xl mx-auto">
        <Card className="border-primary/20">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <FileText className="h-5 w-5 text-accent" />
              Archivo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Nombre:</span>
                <span className="font-semibold">{wizardData.file?.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Registros:</span>
                <span className="font-semibold">{wizardData.parsedData?.length || 0}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Columnas:</span>
                <span className="font-semibold">{wizardData.headers.length}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-primary/20">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Columns className="h-5 w-5 text-accent" />
              Columnas Principales
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Facultad:</span>
                <span className="font-semibold">{wizardData.facultadColumn}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Carrera:</span>
                <span className="font-semibold">{wizardData.carreraColumn}</span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-primary/20">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <Target className="h-5 w-5 text-accent" />
              Criterios de Evaluación
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <p className="text-sm text-muted-foreground mb-3">
                {wizardData.selectedCriteria.length} criterios seleccionados:
              </p>
              <div className="grid grid-cols-1 gap-2">
                {wizardData.selectedCriteria.map((criterion, index) => (
                  <div key={index} className="flex items-center gap-2 text-sm">
                    <Check className="h-4 w-4 text-success" />
                    <span>{criterion}</span>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-primary/20">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-lg">
              <FileText className="h-5 w-5 text-accent" />
              Análisis de Comentarios
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Columna de Comentarios:</span>
                <span className="font-semibold">{wizardData.comentariosColumn}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Esta columna será analizada con IA para generar recomendaciones por facultad y carrera
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex justify-between pt-4 max-w-3xl mx-auto">
        <Button variant="outline" onClick={onBack} disabled={isProcessing}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          Atrás
        </Button>
        <Button
          onClick={() => setShowModal(true)}
          className="bg-success hover:bg-success/90 text-success-foreground"
          disabled={isProcessing}
        >
          {isProcessing ? "Procesando..." : "Crear Versión"}
        </Button>
      </div>

      <ConfirmationModal
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onConfirm={handleCreate}
        title="Confirmar Creación de Versión"
        description="¿Estás seguro de que deseas crear esta versión con la configuración mostrada?"
      >
        <div className="mt-4 p-4 bg-muted rounded-lg">
          <p className="text-sm text-muted-foreground">
            Se procesarán <strong>{wizardData.parsedData?.length || 0} registros</strong> con{" "}
            <strong>{wizardData.selectedCriteria.length} criterios</strong> de evaluación.
          </p>
        </div>
      </ConfirmationModal>
    </div>
  );
};

export default SummaryStep;
