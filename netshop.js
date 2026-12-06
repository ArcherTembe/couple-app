(() => {
  const config = window.NETSHOP_CONFIG || {};

  async function verifyPayment(reference) {
    if (!config.verifyUrl) {
      throw new Error("NetShop verification endpoint is not configured.");
    }

    const response = await fetch(config.verifyUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({
        reference: reference || null,
        slug: JSON.parse(localStorage.getItem("draft_page") || "{}").slug || null
      })
    });

    const responseText = await response.text();
    let result = {};
    try {
      result = responseText ? JSON.parse(responseText) : {};
    } catch (_) {
      throw new Error(`Verification API returned ${response.status}: ${responseText.slice(0, 180)}`);
    }
    if (!response.ok) throw new Error(result.error || `Verification failed (${response.status})`);
    return result?.paid === true;
  }

  async function pollUntilPaid(reference, onPaid, onState) {
    if (!config.verifyUrl) {
      onState?.("Configure the secure NetShop verification endpoint to unlock automatically.");
      return;
    }

    const attempts = config.maxPollAttempts || 120;
    for (let attempt = 0; attempt < attempts; attempt++) {
      try {
        const paid = await verifyPayment(reference);
        if (paid) {
          onPaid?.();
          return;
        }
      } catch (error) {
        onState?.(error.message);
      }

      if (attempt % 5 === 0) {
        onState?.(`Checking payment...`);
      }
      await new Promise((resolve) => setTimeout(resolve, config.pollIntervalMs || 3000));
    }

    onState?.("Payment is not confirmed yet. Keep this page open or verify again.");
  }

  window.NetShopPayments = { verifyPayment, pollUntilPaid };
})();
