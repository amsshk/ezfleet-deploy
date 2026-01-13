import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabaseClient';

type HarRequest = {
  url: string;
  method: string;
};

export default function HarViewer() {
  const [requests, setRequests] = useState<HarRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadHarFiles() {
      try {
        const { data, error } = await supabase.storage
          .from('data')
          .list('', { limit: 100 });

        if (error) throw new Error(error.message);

        const harFiles = data.filter((file) => file.name.endsWith('.har'));

        // Load all HAR files in parallel
        const requestPromises = harFiles.map(async (file) => {
          try {
            const { data: urlData } = supabase.storage
              .from('data')
              .getPublicUrl(file.name);

            const res = await fetch(urlData.publicUrl);
            const harJson = await res.json();

            const entries = harJson?.log?.entries || [];
            return entries.map((entry: any) => ({
              url: entry.request.url,
              method: entry.request.method,
            }));
          } catch (err) {
            console.warn(`Skipping ${file.name}:`, err);
            return []; // skip broken files
          }
        });

        const results = await Promise.all(requestPromises);
        const allRequests = results.flat();
        setRequests(allRequests);
      } catch (err: any) {
        setError(err.message || 'Failed to load HAR files');
      } finally {
        setLoading(false);
      }
    }

    loadHarFiles();
  }, []);

  if (loading) return <p>Loading HAR data...</p>;
  if (error) return <p>Error: {error}</p>;

  return (
    <div>
      <h2>HAR Requests ({requests.length})</h2>
      <ul>
        {requests.map((req, idx) => (
          <li key={idx}>
            [{req.method}] {req.url}
          </li>
        ))}
      </ul>
    </div>
  );
}
