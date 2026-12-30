# Product Image Manager

Open /admin/product-images as a product administrator or inventory manager. The manager reads the connected Product table, including unpublished items. It never imports a CSV or publishes a product.

Run prisma migrate deploy on additional environments. Configure these server-only variables in Vercel and redeploy. Keep all values out of source control.

- BRAVE_SEARCH_API_KEY for Brave Image Search. Use a plan allowing storage of results. Search results grant no image rights.
- CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET for signed Cloudinary uploads.

Choose Images missing and optionally filter by category. Select all filtered records or individual rows and start search. Keep the tab open. Processing is sequential, with 1.5 seconds between products. Results are persisted per product. Normal searches reuse results for 24 hours, manual retries have a 30 second cooldown. After interruption reselect the missing rows. Failures can be retried separately.

Search checks title evidence against brand and model, MPN or SKU. A limited set of processor and GPU codes can also be inferred. For vague names, supply a manufacturer page and direct HTTPS image in Find images. Supported files are static JPEG, PNG or WebP, minimum 500 pixels per side, maximum 8 MB and 25 megapixels. Redirects are blocked.

Inspect the full preview, exact variant and original source. Confirm rights with the supplier and record a permission reference before approval. Approval appends unless a replacement is selected. The first photo is primary. Deletion removes the gallery association only. Cloudinary originals are retained for manual cleanup, including possible orphan uploads after database conflicts. Review activity in the admin log.
