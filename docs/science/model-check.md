# Local model check

Run `python scripts/evaluate_local.py --model NAME:TAG` with an installed, local-only Ollama model. The optional script submits the public synthetic fixture to a loopback endpoint. It does not use the catalog, execute model output or download a missing model. Only use local models. Save results outside the checkout.

The ten fixed questions cover five identifier matches and five cases requiring an explicit UNKNOWN. The comparator is a dictionary lookup specialized for the fixed question format. Exact matches measure compliance on this fixture only. Record the digest, prompt, settings and errors. Review the responses for unsupported claims. Do not interpret this as an assessment of scientific reasoning, biological knowledge or model safety.

Keep AI suggestions separate from the evidence catalog. Use deterministic identifier lookup in the explorer. No model is required to run the app.
