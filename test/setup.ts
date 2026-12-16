export default async function globalSetup(): Promise<void> {
  process.env.CDS_TYPESCRIPT = "true";
}
