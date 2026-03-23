const fs = require("node:fs").promises;
const path = require("node:path");
const { Pool } = require("pg");

const connectionString =
	"postgresql://user:asdfasdf@localhost:5439/cashininthree";
const pool = new Pool({ connectionString });

const rootDir = __dirname;

async function syncGames() {
	const client = await pool.connect();
	try {
		const entries = await fs.readdir(rootDir, { withFileTypes: true });
		const gameDirs = entries.filter(
			(dirent) => dirent.isDirectory() && dirent.name !== "archive",
		);

		for (const dir of gameDirs) {
			const infoPath = path.join(rootDir, dir.name, "info.json");
			try {
				const infoContent = await fs.readFile(infoPath, "utf8");
				const info = JSON.parse(infoContent);

				const gameName = info.name;
				const gameVersion = info.version;
				const dbGameName = `${gameName}NLC`;

				console.log(`Processing ${gameName} (version ${gameVersion})`);

				const { rows } = await client.query(
					"SELECT * FROM games WHERE name = $1",
					[dbGameName],
				);

				if (rows.length > 0) {
					// Game found, check version
					const dbGame = rows[0];
					if (dbGame.version !== gameVersion) {
						console.log(
							`  -> Found ${dbGameName}. Version mismatch (DB: ${dbGame.version}, File: ${gameVersion}). Updating...`,
						);
						await client.query(
							"UPDATE games SET version = $1, updated_at = NOW() WHERE id = $2",
							[gameVersion, dbGame.id],
						);
						console.log(
							`  -> Updated ${dbGameName} to version ${gameVersion}.`,
						);
					} else {
						console.log(`  -> Found ${dbGameName}. Version is up to date.`);
					}
				} else {
					// Game not found, create it
					console.log(
						`  -> ${dbGameName} not found in the database. Creating...`,
					);
					const newGame = {
						name: dbGameName,
						title: gameName,
						description: null,
						category: "slots",
						tags: "{}",
						thumbnail_url: null,
						banner_url: null,
						developer: "nolimit",
						provider_id: null,
						total_wagered: 0,
						total_won: 0,
						target_rtp: null,
						is_featured: true,
						is_active: true,
						operator_id: null,
						version: gameVersion,
						isHorizontal: false,
						status: 0,
						stat_in: 0,
						stat_out: 0,
					};

					const insertQuery = `
                        INSERT INTO games(name, title, description, category, tags, thumbnail_url, banner_url, developer, provider_id, total_wagered, total_won, target_rtp, is_featured, is_active, operator_id, version, isHorizontal, status, stat_in, stat_out, created_at, updated_at)
                        VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, NOW(), NOW())
                    `;
					const insertValues = [
						newGame.name,
						newGame.title,
						newGame.description,
						newGame.category,
						newGame.tags,
						newGame.thumbnail_url,
						newGame.banner_url,
						newGame.developer,
						newGame.provider_id,
						newGame.total_wagered,
						newGame.total_won,
						newGame.target_rtp,
						newGame.is_featured,
						newGame.is_active,
						newGame.operator_id,
						newGame.version,
						newGame.isHorizontal,
						newGame.status,
						newGame.stat_in,
						newGame.stat_out,
					];

					await client.query(insertQuery, insertValues);
					console.log(
						`  -> Created new game: ${dbGameName} with version ${gameVersion}.`,
					);
				}
			} catch (err) {
				if (err.code === "ENOENT") {
					console.warn(
						`- WARNING: No info.json found in ${dir.name}. Skipping.`,
					);
				} else {
					console.error(`- ERROR processing ${dir.name}:`, err);
				}
			}
			console.log("---------------------------------");
		}
	} finally {
		client.release();
	}
}

syncGames()
	.then(() => {
		console.log("Game synchronization complete.");
		pool.end();
	})
	.catch((err) => {
		console.error("An unexpected error occurred:", err);
		pool.end();
	});
