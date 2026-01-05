// components/HarFileList.tsx
import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabaseClient';

export default function HarFileList() {
  const [files, setFiles] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadFiles() {
      const { data, error } = await supabase.storage
        .from('data')
        .list('', { limit: 100 });

      if (error) {
        setError(error.message);
        return;
      }

      const urls = data
        .filter((file) => file.name.endsWith('.har') || file.name.endsWith('.HAR'))
        .map((file) =>
          supabase.storage.from('data').getPublicUrl(file.name).data.publicUrl
        );

      setFiles(urls);
    }

    loadFiles();
  }, []);

  if (error) return <p className="text-red-500">Error: {error}</p>;

  return (
    <div>
      <h2 className="text-xl font-bold mb-2">HAR Files</h2>
      <ul className="space-y-2">
        {files.map((url, idx) => (
          <li key={idx}>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="text-blue-600 underline"
            >
              {url.split('/').pop()}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
