import {select, confirm, input} from "@inquirer/prompts"
import {IProvider} from "./providers/iprovider.ts";
import {APKPureProvider} from "./providers/apkpure.ts";
import {ContentResult} from "../models/content_result.ts";

const PROVIDERS: Array<IProvider> = [
	new APKPureProvider(),
]

if (import.meta.main) {
	const provider = await select({
		message: "Choose a provider!",
		choices: [
			...PROVIDERS.map(provider => ({
				name: provider.NAME,
				value: provider,
			})),
		],
	});

	const documents = await provider.getDocuments();
	const allResults: Array<ContentResult> = [];

	for (const doc of documents) {
		const thisDocsResults = provider.getResults(doc);
		if (thisDocsResults instanceof Error) {
			console.error(`An error occured: ${thisDocsResults.message}`);
			continue;
		}

		allResults.push(...thisDocsResults);
	}

	if (allResults.length === 0) {
		console.log("No results found.");
	} else {
		const filePath = `${provider.NAME}.results.json`;

		if (await confirm({
			message: `Do you want to save ${allResults.length} ${allResults.length == 1 ? "result" : "results"} to ${filePath}?`,
			default: true,
		})) {
			await Deno.writeTextFile(filePath, JSON.stringify(allResults, null, 2));
			console.log(`Results saved!`);
		}
	}
}
