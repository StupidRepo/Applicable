import {ContentResult} from "../models/content_result.ts";
import {Eta} from "@eta-dev/eta";
import path from "node:path";
import moment from "@npm/moment"
import {select} from "@inquirer/prompts";

class Template {
	constructor(
		public basename: string,
		public results: Array<ContentResult>
	) {}
}

if(import.meta.main) {
	const args = Deno.args;
	if (args.length === 0) {
		console.error("Please provide a file path as an argument.");
		Deno.exit(1);
	}

	const filePath = args[0];
	try {
		const results: Array<ContentResult> = JSON.parse(await Deno.readTextFile(filePath));
		if (results.length === 0) {
			console.log("No results found in the file.");
			Deno.exit(0);
		}

		const sortBy = await select({
			message: "How would you like to sort the results?",
			choices: [
				{ name: "Upload Date (newest -> oldest)", value: "des" },
				{ name: "Upload Date (oldest -> newest)", value: "asc" }
			],
			default: "des"
		});

		results.sort((a, b) => {
			const dateA = new Date(a.modified_date).getTime();
			const dateB = new Date(b.modified_date).getTime();
			return sortBy === "des" ? dateB - dateA : dateA - dateB;
		});

		const basename = path.basename(filePath, path.extname(filePath));
		const content = generateHtmlFromResults(new Template(basename, results));

		Deno.writeTextFileSync(`./${basename}.html`, content);
		console.log(`HTML file generated: ${basename}.html`);
	} catch (error) {
		console.error("Error reading or parsing file:", error);
		Deno.exit(1);
	}
}

function generateHtmlFromResults(data: Template) : string {
	const eta = new Eta();
	eta.loadTemplate("@template", Deno.readTextFileSync("./template.eta"));
	return eta.render("@template", {
		data,
		moment
	});
}