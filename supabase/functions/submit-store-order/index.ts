import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const body = await req.json();
    if (body?.website) return json({ error: "Invalid request" }, 400);

    const donorName = typeof body.donor_name === "string" ? body.donor_name.trim() : "";
    const phone = typeof body.donor_phone === "string" ? body.donor_phone.trim() : "";
    const email = typeof body.donor_email === "string" && body.donor_email.trim() ? body.donor_email.trim() : null;
    const typeId = typeof body.donation_type_id === "string" ? body.donation_type_id : "";
    const amount = Number(body.amount);

    if (donorName.length > 100 || phone.length > 20 || (email && email.length > 150)) {
      return json({ error: "تجاوز أحد الحقول الحد المسموح." }, 400);
    }
    if (!/^(05\d{8}|5\d{8}|9665\d{8}|\+9665\d{8})$/.test(phone.replace(/[\s-]/g, ""))) {
      return json({ error: "رقم الجوال السعودي غير صحيح." }, 400);
    }
    if (!Number.isFinite(amount) || amount < 1 || amount > 100000) {
      return json({ error: "المبلغ يجب أن يكون بين 1 و100000 ريال." }, 400);
    }
    if (!/^[0-9a-f-]{36}$/i.test(typeId)) return json({ error: "نوع التبرع غير صحيح." }, 400);

    const url = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!url || !serviceKey) throw new Error("Server configuration is incomplete");

    const admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const { data: donationType, error: typeError } = await admin
      .from("donation_types")
      .select("id,name")
      .eq("id", typeId)
      .eq("is_active", true)
      .maybeSingle();

    if (typeError || !donationType) return json({ error: "نوع التبرع غير متاح حالياً." }, 400);

    const { data: order, error: insertError } = await admin
      .from("store_orders")
      .insert({
        donor_name: donorName || null,
        donor_phone: phone,
        donor_email: email,
        donation_type_id: donationType.id,
        donation_type_name: donationType.name,
        amount,
        currency: "SAR",
        payment_mode: "demo",
        payment_status: "demo_success",
        order_status: "new",
        make_status: "pending",
      })
      .select("order_number")
      .single();

    if (insertError) {
      console.error("store order insert failed", insertError);
      return json({ error: "تعذر حفظ الطلب. حاول مرة أخرى." }, 500);
    }

    return json({
      success: true,
      order_number: order.order_number,
      payment_mode: "demo",
      payment_status: "demo_success",
      make_status: "pending",
      message: "تم حفظ الطلب التجريبي. لم يتم تحصيل أي مبلغ.",
    });
  } catch (error) {
    console.error("submit-store-order error", error);
    return json({ error: "حدث خطأ أثناء تسجيل الطلب." }, 500);
  }
});