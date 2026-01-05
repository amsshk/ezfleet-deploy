// pages/index.tsx (or any component/page you want)

import { useEffect, useState } from 'react';
import { supabase } from './supabaseClient';

export default function Home() {
  const [files, setFiles] = useState<string[]>([]);

  useEffect(() => {
    async function loadFiles() {
      const { data, error } = await supabase.storage.from('data').list('', {
        limit: 100,
      });

      if (error) {
        console.error('Error listing files:', error.message);
        return;
      }

      const urls = data.map((file) =>
        supabase.storage.from('data').getPublicUrl(file.name).data.publicUrl
      );

      setFiles(urls);
    }

    loadFiles();
  }, []);

  return (
    <div>
      <h1>Files in Supabase Storage</h1>
      <ul>
        {files.map((url, index) => (
          <li key={index}>
            <a href={url} target="_blank" rel="noreferrer">
              {url.split('/').pop()}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
