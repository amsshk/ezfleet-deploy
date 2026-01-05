// api/supabase-webhook.ts

export default async function handler(req: any, res: any) {
  console.log("Webhook received:", req.body);

  res.status(200).json({
    success: true,
    received: req.body,
  });
}
