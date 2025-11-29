import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { datasetId, dataObjects, facultadColumn, carreraColumn, fileName, comentariosColumn } = await req.json();

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log(`Procesando ${dataObjects.length} registros para dataset ${datasetId}`);

    // Extraer facultades y carreras únicas
    const facultadesUnicas = new Set<string>();
    const carrerasPorFacultad: Record<string, Set<string>> = {};

    dataObjects.forEach((row: any) => {
      const facultad = row[facultadColumn];
      const carrera = row[carreraColumn];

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

    // Insertar facultades en batch
    const facultadIds: Record<string, string> = {};
    const facultadesArray = Array.from(facultadesUnicas);
    
    // Obtener facultades existentes en batch
    const { data: existingFacultades } = await supabase
      .from('facultades')
      .select('id, nombre')
      .in('nombre', facultadesArray);

    // Guardar IDs de facultades existentes
    if (existingFacultades) {
      existingFacultades.forEach(fac => {
        facultadIds[fac.nombre] = fac.id;
      });
    }

    // Insertar solo facultades nuevas
    const nuevasFacultades = facultadesArray.filter(nombre => !facultadIds[nombre]);
    if (nuevasFacultades.length > 0) {
      const { data: insertedFacultades, error: facError } = await supabase
        .from('facultades')
        .insert(nuevasFacultades.map(nombre => ({ nombre })))
        .select('id, nombre');

      if (facError) throw facError;

      if (insertedFacultades) {
        insertedFacultades.forEach(fac => {
          facultadIds[fac.nombre] = fac.id;
        });
      }
    }

    // Insertar carreras en batch por facultad
    for (const [facNombre, carreras] of Object.entries(carrerasPorFacultad)) {
      const facultadId = facultadIds[facNombre];
      if (!facultadId) continue;

      const carrerasArray = Array.from(carreras);

      // Obtener carreras existentes
      const { data: existingCarreras } = await supabase
        .from('carreras')
        .select('nombre')
        .eq('facultad_id', facultadId)
        .in('nombre', carrerasArray);

      const existingNames = new Set(existingCarreras?.map(c => c.nombre) || []);
      const nuevasCarreras = carrerasArray.filter(nombre => !existingNames.has(nombre));

      // Insertar solo carreras nuevas
      if (nuevasCarreras.length > 0) {
        const { error: carError } = await supabase
          .from('carreras')
          .insert(nuevasCarreras.map(nombre => ({
            facultad_id: facultadId,
            nombre
          })));

        if (carError) {
          console.error('Error insertando carreras:', carError);
        }
      }
    }

    // Obtener siguiente número de versión
    const { data: existingVersions, error: versionError } = await supabase
      .from('dataset_versions')
      .select('version_number')
      .eq('dataset_id', datasetId)
      .order('version_number', { ascending: false })
      .limit(1);

    if (versionError) throw versionError;

    const nextVersionNumber = existingVersions && existingVersions.length > 0
      ? existingVersions[0].version_number + 1
      : 1;

    // Crear la nueva versión
    const { data: newVersion, error: insertError } = await supabase
      .from('dataset_versions')
      .insert({
        dataset_id: datasetId,
        version_number: nextVersionNumber,
        file_path: fileName,
        data: dataObjects,
        comentarios_column: comentariosColumn,
      })
      .select()
      .single();

    if (insertError) throw insertError;

    console.log(`Versión ${nextVersionNumber} creada con ID: ${newVersion.id}`);

    // Analizar comentarios de forma asíncrona (sin bloquear la respuesta)
    if (newVersion && comentariosColumn) {
      console.log('Iniciando análisis de comentarios en background...');
      
      // Usar fetch para invocar la función de análisis sin esperar
      fetch(`${supabaseUrl}/functions/v1/analizar-comentarios`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${supabaseKey}`,
        },
        body: JSON.stringify({ versionId: newVersion.id })
      }).catch(error => {
        console.error('Error iniciando análisis de comentarios:', error);
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        version: newVersion,
        stats: {
          registros: dataObjects.length,
          facultades: facultadesUnicas.size,
          carreras: Object.values(carrerasPorFacultad).reduce((sum, set) => sum + set.size, 0)
        }
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Error en crear-version:', error);
    return new Response(
      JSON.stringify({
        error: error instanceof Error ? error.message : 'Error desconocido'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 500,
      }
    );
  }
});
