import fs from "fs";
import postgres from "postgres";

async function run() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const directUrl = process.env.DATABASE_URL;
  if (!directUrl) {
    console.error("DATABASE_URL is not set.");
    process.exit(1);
  }

  const u = new URL(directUrl);
  const dbProjectRef = u.hostname.split(".")[1] || "";
  const apiProjectRef = supabaseUrl ? new URL(supabaseUrl).hostname.split(".")[0] : "";

  if (apiProjectRef && dbProjectRef && apiProjectRef !== dbProjectRef) {
    console.warn(
      `Warning: NEXT_PUBLIC_SUPABASE_URL points to project "${apiProjectRef}", while DATABASE_URL points to "${dbProjectRef}".`
    );
    console.warn(
      `Update DATABASE_URL in .env to match "${apiProjectRef}", or paste supabase/tasks.sql directly in the "${apiProjectRef}" Supabase SQL Editor.`
    );
  }

  const projectRef = apiProjectRef || dbProjectRef;

  const connectionCandidates = [
    directUrl,
    `postgresql://${encodeURIComponent(`postgres.${projectRef}`)}:${encodeURIComponent(u.password)}@aws-0-ap-south-1.pooler.supabase.com:5432/postgres`,
    `postgresql://${encodeURIComponent(`postgres.${projectRef}`)}:${encodeURIComponent(u.password)}@aws-0-ap-south-1.pooler.supabase.com:6543/postgres`,
  ];

  let applied = false;

  for (const connStr of connectionCandidates) {
    const masked = connStr.replace(/:([^@]+)@/, ":****@");
    console.log(`Trying connection: ${masked}`);
    let sql: ReturnType<typeof postgres> | null = null;
    try {
      sql = postgres(connStr, { ssl: "require", connect_timeout: 5 });
      const test = await sql`select current_database() as db`;
      console.log(`Connected to database: ${test[0]?.db}`);

      const migration = fs.readFileSync("supabase/tasks.sql", "utf8");
      console.log("Applying tasks migration...");
      await sql.unsafe(migration);
      console.log("Tasks migration applied successfully!");

      const taskCols = await sql`
        select column_name, data_type
        from information_schema.columns
        where table_name = 'team_tasks'
        order by ordinal_position
      `;
      console.log("team_tasks columns:", taskCols.map((c) => `${c.column_name} (${c.data_type})`));

      applied = true;
      await sql.end();
      break;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      console.log(`Failed with: ${msg}`);
      if (sql) {
        try {
          await sql.end();
        } catch {}
      }
    }
  }

  if (!applied) {
    console.log("Could not auto-apply migration via pooler/direct connection.");
    process.exit(2);
  }
}

run();
