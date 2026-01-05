import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@4.0.0";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NotificationRequest {
  type: "rental_confirmation" | "rental_reminder" | "return_reminder" | "overdue_notification" | "payment_receipt";
  customerEmail: string;
  customerName: string;
  rentalDetails?: {
    contractNumber: string;
    vehicleMake: string;
    vehicleModel: string;
    plateNumber: string;
    startDate: string;
    endDate: string;
    totalAmount: number;
    pickupLocation?: string;
  };
  paymentDetails?: {
    amount: number;
    paymentReference: string;
    paymentDate: string;
  };
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const notification: NotificationRequest = await req.json();
    console.log("Processing notification:", notification.type);

    let subject = "";
    let html = "";

    switch (notification.type) {
      case "rental_confirmation":
        subject = `Rental Confirmation - ${notification.rentalDetails?.contractNumber}`;
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #2563eb;">Rental Confirmation</h1>
            <p>Dear ${notification.customerName},</p>
            <p>Your rental has been confirmed! Here are the details:</p>
            <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Contract Number:</strong> ${notification.rentalDetails?.contractNumber}</p>
              <p><strong>Vehicle:</strong> ${notification.rentalDetails?.vehicleMake} ${notification.rentalDetails?.vehicleModel}</p>
              <p><strong>Plate Number:</strong> ${notification.rentalDetails?.plateNumber}</p>
              <p><strong>Pickup Date:</strong> ${new Date(notification.rentalDetails?.startDate || "").toLocaleDateString()}</p>
              <p><strong>Return Date:</strong> ${new Date(notification.rentalDetails?.endDate || "").toLocaleDateString()}</p>
              <p><strong>Total Amount:</strong> AED ${notification.rentalDetails?.totalAmount}</p>
              ${notification.rentalDetails?.pickupLocation ? `<p><strong>Pickup Location:</strong> ${notification.rentalDetails.pickupLocation}</p>` : ""}
            </div>
            <p>We look forward to serving you!</p>
            <p style="color: #6b7280; font-size: 12px; margin-top: 30px;">This is an automated message. Please do not reply.</p>
          </div>
        `;
        break;

      case "rental_reminder":
        subject = `Reminder: Your Rental Starts Soon`;
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #2563eb;">Rental Reminder</h1>
            <p>Dear ${notification.customerName},</p>
            <p>This is a friendly reminder that your rental starts soon:</p>
            <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Contract Number:</strong> ${notification.rentalDetails?.contractNumber}</p>
              <p><strong>Vehicle:</strong> ${notification.rentalDetails?.vehicleMake} ${notification.rentalDetails?.vehicleModel}</p>
              <p><strong>Pickup Date:</strong> ${new Date(notification.rentalDetails?.startDate || "").toLocaleDateString()}</p>
            </div>
            <p>Please ensure you bring all required documents.</p>
          </div>
        `;
        break;

      case "return_reminder":
        subject = `Reminder: Vehicle Return Due Soon`;
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #f59e0b;">Return Reminder</h1>
            <p>Dear ${notification.customerName},</p>
            <p>Your rental period is ending soon. Please return the vehicle by:</p>
            <div style="background: #fef3c7; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Return Date:</strong> ${new Date(notification.rentalDetails?.endDate || "").toLocaleDateString()}</p>
              <p><strong>Vehicle:</strong> ${notification.rentalDetails?.vehicleMake} ${notification.rentalDetails?.vehicleModel}</p>
              <p><strong>Plate Number:</strong> ${notification.rentalDetails?.plateNumber}</p>
            </div>
            <p>Late returns may incur additional charges.</p>
          </div>
        `;
        break;

      case "overdue_notification":
        subject = `URGENT: Overdue Vehicle Return`;
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #dc2626;">Overdue Vehicle Notice</h1>
            <p>Dear ${notification.customerName},</p>
            <p><strong>Your rental vehicle is now overdue.</strong></p>
            <div style="background: #fee2e2; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #dc2626;">
              <p><strong>Expected Return Date:</strong> ${new Date(notification.rentalDetails?.endDate || "").toLocaleDateString()}</p>
              <p><strong>Vehicle:</strong> ${notification.rentalDetails?.vehicleMake} ${notification.rentalDetails?.vehicleModel}</p>
              <p><strong>Plate Number:</strong> ${notification.rentalDetails?.plateNumber}</p>
            </div>
            <p>Please contact us immediately to arrange the return. Additional fees apply for late returns.</p>
          </div>
        `;
        break;

      case "payment_receipt":
        subject = `Payment Receipt - ${notification.paymentDetails?.paymentReference}`;
        html = `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <h1 style="color: #059669;">Payment Received</h1>
            <p>Dear ${notification.customerName},</p>
            <p>Thank you for your payment. Here are the details:</p>
            <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
              <p><strong>Amount Paid:</strong> AED ${notification.paymentDetails?.amount}</p>
              <p><strong>Payment Reference:</strong> ${notification.paymentDetails?.paymentReference}</p>
              <p><strong>Payment Date:</strong> ${new Date(notification.paymentDetails?.paymentDate || "").toLocaleDateString()}</p>
            </div>
            <p>Keep this receipt for your records.</p>
          </div>
        `;
        break;
    }

    const emailResponse = await resend.emails.send({
      from: "Car Rental System <onboarding@resend.dev>",
      to: [notification.customerEmail],
      subject,
      html,
    });

    console.log("Email sent successfully:", emailResponse);

    return new Response(JSON.stringify({ success: true, data: emailResponse }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error sending notification:", error);
    return new Response(
      JSON.stringify({ success: false, error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
