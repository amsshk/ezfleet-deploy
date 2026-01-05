import type { VercelRequest, VercelResponse } from '@vercel/node';
import { put } from '@vercel/blob';
import { createClient } from '@supabase/supabase-js';
import crypto from 'crypto';

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
);

function getHash(buffer: Buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Authorization
  const auth = req.headers.authorization;
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).send("Unauthorized");
  }

  // Fetch files
  const { data: files, error } = await supabase.storage
    .from('data')
    .list('', { limit: 1000 });

  if (error || !files) {
    return res.status(500).json({ error: "Failed to list files" });
  }

  const uploaded: string[] = [];

  for (const file of files) {
    const { data: fileData } = await supabase.storage
      .from('data')
      .download(file.name);

    if (!fileData) continue;

    const buffer = Buffer.from(await fileData.arrayBuffer());
    const hash = getHash(buffer);

    const head = await fetch(`https://blob.vercel-storage.com/data/${file.name}`, {
      method: 'HEAD'
    });

    if (head.ok && head.headers.get("x-vercel-hash") === hash) {
      continue; // no change → skip
    }

    const blob = await put(`data/${file.name}`, buffer, {
      access: "public",
      headers: { "x-vercel-hash": hash }
    });

    uploaded.push(blob.url);
  }

  return res.status(200).json({ uploaded });
}

