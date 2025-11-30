import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.39.3';

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

function chunkArray(array: any[], size: number) {
  const out = [];
  for (let i = 0; i < array.length; i += size) {
    out.push(array.slice(i, i + size));
  }
  return out;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const {
      datasetId,
      dataObjects,
      facultadColumn,
      carreraColumn,
      fileName,
      comentariosColumn,
    } = await req.json();

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    console.log(`🚀 Procesando ${dataObjects.length} filas`);

    /* -------------------------
       1. FACULTADES Y CARRERAS
       ------------------------- */
    const facSet = new Set<string>();
    const carMap: Record<string, Set<string>> = {};

    for (const row of dataObjects) {
      const fac = (row[facultadColumn] || "").trim();
      const car = (row[carreraColumn] || "").trim();

      if (!fac) continue;
      facSet.add(fac);

      if (!carMap[fac]) carMap[fac] = new Set();
      if (car) carMap[fac].add(car);
    }

    const facArr = [...facSet];

    // Facultades existentes
    const { data: existingFac } = await supabase
      .from("facultades")
      .select("id,nombre")
      .in("nombre", facArr);

    const facIds: Record<string, string> = {};
    existingFac?.forEach((f) => (facIds[f.nombre] = f.id));

    // Insertar nuevas
    const newFac = facArr.filter((f) => !facIds[f]);

    if (newFac.length > 0) {
      const { data: inserted } = await supabase
        .from("facultades")
        .insert(newFac.map((n) => ({ nombre: n })))
        .select();

      inserted?.forEach((f) => (facIds[f.nombre] = f.id));
    }

    /* -------------------------
       2. Insertar CARRERAS
       ------------------------- */
    for (const [fac, carreras] of Object.entries(carMap)) {
      const facultadId = facIds[fac];
      if (!facultadId) continue;

      const carrerasArr = [...carreras];

      const { data: existing } = await supabase
        .from("carreras")
        .select("nombre")
        .eq("facultad_id", facultadId)
        .in("nombre", carrerasArr);

      const existingSet = new Set(existing?.map((c) => c.nombre));

      const nuevas = carrerasArr.filter((c) => !existingSet.has(c));

      for (const chunk of chunkArray(nuevas, 250)) {
        await supabase.from("carreras").insert(
          chunk.map((nombre) => ({
            facultad_id: facultadId,
            nombre,
          }))
        );
      }
    }

    /* -------------------------
       3. NUEVA VERSIÓN
       ------------------------- */
    const { data: lastV } = await supabase
      .from("dataset_versions")
      .select("version_number")
      .eq("dataset_id", datasetId)
      .order("version_number", { ascending: false })
      .limit(1);

    const nextVersion = lastV?.length ? lastV[0].version_number + 1 : 1;

    const { data: version } = await supabase
      .from("dataset_versions")
      .insert({
        dataset_id: datasetId,
        version_number: nextVersion,
        file_path: fileName,
        total_rows: dataObjects.length,
        total_columns: Object.keys(dataObjects[0] || {}).length,
        comentarios_column: comentariosColumn,
      })
      .select()
      .single();

    console.log("✔ Nueva versión creada:", version.id);

    /* -------------------------
       4. GUARDAR DATA EN CHUNKS
       ------------------------- */
    const chunks = chunkArray(dataObjects, 300);

    for (const chunk of chunks) {
      await supabase.from("dataset_rows").insert(
        chunk.map((row) => ({
          version_id: version.id,
          data: row,
        }))
      );
    }

    /* -------------------------
       5. ANALIZAR COMENTARIOS (async)
       ------------------------- */
    if (comentariosColumn) {
      supabase.functions.invoke("analizar-comentarios", {
        body: { versionId: version.id },
      });
    }

    return new Response(
      JSON.stringify({
        success: true,
        version,
        stats: {
          filas: dataObjects.length,
          facultades: facArr.length,
        },
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (e) {
    console.error("❌ Error :", e);
    return new Response(JSON.stringify({ error: e.message }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
      status: 500,
    });
  }
});
