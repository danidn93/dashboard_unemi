import { serve } from "https://deno.land/std@0.177.0/http/server.ts";
import OpenAI from "https://esm.sh/openai@4.47.3";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

serve(async (req) => {
  try {
    const { versionId } = await req.json();

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    // Inicializar OpenAI
    const openai = new OpenAI({
      apiKey: Deno.env.get("OPENAI_API_KEY")!,
    });

    // 1️⃣ Obtener configuración de versión
    const { data: version } = await supabase
      .from("dataset_versions")
      .select("col_facultad, col_carrera, comentarios_column")
      .eq("id", versionId)
      .single();

    const colFacultad = version.col_facultad;
    const colCarrera = version.col_carrera;
    const colComentario = version.comentarios_column;

    // 2️⃣ Obtener filas de esa versión
    const { data: rows } = await supabase
      .from("dataset_rows")
      .select("data")
      .eq("version_id", versionId);

    // 3️⃣ Agrupar comentarios por FACULTAD + CARRERA
    const grupos: Record<
      string,
      { facultad: string; carrera: string; comentarios: string[] }
    > = {};

    for (const r of rows) {
      const row = r.data;
      const fac = row[colFacultad] ?? "SIN FACULTAD";
      const car = row[colCarrera] ?? "SIN CARRERA";
      const com = row[colComentario] ?? "";

      if (!com || com.trim() === "") continue;

      const key = `${fac}__${car}`;
      if (!grupos[key]) {
        grupos[key] = {
          facultad: fac,
          carrera: car,
          comentarios: [],
        };
      }
      grupos[key].comentarios.push(com);
    }

    // 4️⃣ Procesar cada facultad+carrera con OpenAI
    for (const key of Object.keys(grupos)) {
      const g = grupos[key];

      const prompt = `
Analiza los siguientes comentarios estudiantiles.
Devuelve un JSON EXACTO con esta estructura:
{
  "resumen_general": "",
  "positivos": [],
  "negativos": [],
  "recomendaciones": []
}

Comentarios:
${g.comentarios.join("\n")}
`;

      const completion = await openai.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
      });

      let text = completion.choices?.[0]?.message?.content || "{}";

      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch {
        parsed = {
          resumen_general: "",
          positivos: [],
          negativos: [],
          recomendaciones: [],
        };
      }

      // 5️⃣ Insertar análisis en la tabla analisis_comentarios
      await supabase.from("analisis_comentarios").upsert(
        {
          version_id: versionId,
          facultad_nombre: g.facultad,
          carrera_nombre: g.carrera,
          comentario_positivo: parsed.positivos.join("\n"),
          comentario_negativo: parsed.negativos.join("\n"),
          recomendaciones: parsed.recomendaciones.join("\n"),
        },
        {
          onConflict: "version_id, facultad_nombre, carrera_nombre",
        }
      );
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { "Content-Type": "application/json" },
    });

  } catch (e) {
    return new Response(JSON.stringify({ error: e.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" },
    });
  }
});
