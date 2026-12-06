(() => {
  const config = window.SUPABASE_CONFIG || {};
  let client = null;

  if (config.url && config.anonKey && window.supabase?.createClient) {
    client = window.supabase.createClient(config.url, config.anonKey);
  }

  async function uploadImage(file) {
    if (config.signedUploadEndpoint) {
      const form = new FormData();
      form.append("file", file);
      const response = await fetch(config.signedUploadEndpoint, {
        method: "POST",
        body: form,
        credentials: "include"
      });
      if (!response.ok) throw new Error(`Upload failed (${response.status})`);
      const result = await response.json();
      if (result?.publicUrl) return result.publicUrl;
      if (result?.uploadUrl) {
        const upload = await fetch(result.uploadUrl, {
          method: "PUT",
          body: file,
          headers: { "Content-Type": file.type || "image/jpeg" }
        });
        if (!upload.ok) throw new Error(`Upload failed (${upload.status})`);
        return result.publicUrl || null;
      }
      throw new Error("Signed upload response was missing a public URL.");
    }

    if (!client || !config.bucket) return null;

    const safeName = file.name
      .toLowerCase()
      .replace(/[^a-z0-9.-]+/g, "-")
      .replace(/^-|-$/g, "") || "memory.jpg";
    const path = `drafts/${crypto.randomUUID?.() || Date.now()}-${safeName}`;

    const { error } = await client.storage
      .from(config.bucket)
      .upload(path, file, { cacheControl: "3600", upsert: false, contentType: file.type || "image/jpeg" });

    if (error) throw error;

    const { data } = client.storage.from(config.bucket).getPublicUrl(path);
    return data?.publicUrl || null;
  }

  async function saveDraft(draft) {
    if (config.draftEndpoint) {
      const response = await fetch(config.draftEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ draft })
      });
      if (!response.ok) throw new Error(`Draft save failed (${response.status})`);
      return response.json();
    }

    if (!client) throw new Error("Supabase is not configured.");

    const slug = String(draft.slug || "").trim() || null;
    const row = {
      slug,
      draft,
      is_paid: localStorage.getItem("isPaid") === "true",
      pin: draft.pinHash || null,
      updated_at: new Date().toISOString()
    };

    const query = slug
      ? client.from(config.draftTable).upsert(row, { onConflict: "slug" })
      : client.from(config.draftTable).insert(row);

    const { error } = await query;
    if (error) throw error;
  }

  async function loadPublished(slug) {
    if (!client) throw new Error("Supabase is not configured.");

    const { data, error } = await client
      .from(config.draftTable)
      .select("draft,is_paid,pin")
      .eq("slug", slug)
      .eq("is_paid", true)
      .maybeSingle();

    if (error) throw error;
    if (!data) return null;

    return {
      draft: data.draft,
      pinHash: data.pin || ""
    };
  }

  window.KeepsakeSupabase = {
    configured: !!client,
    uploadImage,
    saveDraft,
    loadPublished
  };
})();
