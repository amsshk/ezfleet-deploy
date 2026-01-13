import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export default function HomePage() {
  const [files, setFiles] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchFiles() {
      const { data, error } = await supabase.storage
        .from("data")
        .list("", { limit: 100 });

      if (error) {
        console.error("Error loading files:", error.message);
        return;
      }

      const urls = data
        .filter((file) => file.name.endsWith(".har"))
        .map((file) =>
          supabase.storage.from("data").getPublicUrl(file.name).data.publicUrl
        );

      setFiles(urls);
      setLoading(false);
    }

    fetchFiles();
  }, []);

  return (
    <main className="p-6">
      <h1 className="text-2xl font-bold mb-4">HAR Files</h1>
      {loading ? (
        <p className="text-muted-foreground">Loading HAR files...</p>
      ) : (
        <ul className="space-y-2">
          {files.map((url, i) => (
            <li key={i}>
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="text-blue-600 hover:underline"
              >
                {url.split("/").pop()}
              </a>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
