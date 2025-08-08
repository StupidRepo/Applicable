import {DOMParser, HTMLDocument} from "@b-fuse/deno-dom";
import {input} from "@inquirer/prompts";
import {sprintf} from "@std/fmt/printf"

import {IProvider} from "./iprovider.ts";

import {ContentResult} from "../../models/content_result.ts";

export class APKPureProvider implements IProvider {
	get NAME(): string { return "APKPure"; }

	private BASE_URL: string = "https://apkpure.com";
	private FETCH_URL: string = this.BASE_URL + "/developer/%s";
	private FETCH_PAGED_URL: string = this.BASE_URL + "/developer/%s?page=%d";

	async getDocuments(): Promise<Array<HTMLDocument>> {
		let devName: string = "";
		while (!devName) {
			devName = await input({
				message: "Enter the developer name (e.g., 'Google LLC')",
				validate(value) {
					if (value.trim() === "") {
						return "Developer name cannot be empty.";
					}
					return true;
				},
				default: "Google LLC",
			});
		}

		const documents: Array<HTMLDocument> = [];
		const url = sprintf(this.FETCH_URL, encodeURIComponent(devName));
		console.log(`Fetching page 1 from ${url}...`);

		const response = await fetch(url);
		if (!response.ok) {
			throw new Error(`Failed to fetch from ${url}: ${response.statusText}`);
		}

		const text = await response.text();
		const parser = new DOMParser();
		const document = parser.parseFromString(text, "text/html");
		if (!document) {
			throw new Error("Failed to parse the HTML document.");
		}
		documents.push(document);

		console.log(`Fetched page 1, checking for other pages...`);

		// try to get max pages
		const pageElement = document.querySelector(".paging");
		if (pageElement) {
			const ulEl = pageElement.querySelector("ul");
			const liElements = ulEl?.querySelectorAll("li:not(.active)");

			// get last li element, then parse the page number
			if(liElements && liElements.length > 1) {
				const lastLi = liElements[liElements.length - 1 - 1]; // -1 to get the last element, -1 to skip the "next" button
				const lastPageNumber = parseInt(lastLi.textContent?.trim() || "1", 10);
				if (isNaN(lastPageNumber)) {
					throw new Error("Failed to parse the last page number.");
				}

				for (let i = 2; i <= lastPageNumber; i++) {
					console.log(`Fetching page ${i}/${lastPageNumber}...`);
					const pageUrl = sprintf(this.FETCH_PAGED_URL, encodeURIComponent(devName), i);
					const pageResponse = await fetch(pageUrl);
					if (!pageResponse.ok) {
						throw new Error(`Failed to fetch from ${pageUrl}: ${pageResponse.statusText}`);
					}

					const pageText = await pageResponse.text();
					const pageDocument = parser.parseFromString(pageText, "text/html");
					if (!pageDocument) {
						throw new Error(`Failed to parse the HTML document for page ${i}.`);
					}
					documents.push(pageDocument);
				}
			}
		} else {
			console.log("No paging element found, assuming only one page.");
		}

		return documents;
	}

	getResults(document: HTMLDocument): Array<ContentResult> | Error {
		const elements = document.querySelectorAll(".search-dl");
		if (elements.length === 0) {
			throw new Error("No results found!");
		}

		const results: Array<ContentResult> = [];
		for (const element of elements) {
			const urlElement = element.querySelector("dt")?.querySelector("a");
			const iconElement = element.querySelector("dt")?.querySelector("a")?.querySelector("img");

			const metadataElements = element.querySelector("dd")?.querySelectorAll("p");
			const titleElement = metadataElements?.[0];
			const uploadDateElement = metadataElements?.[1];

			if (!urlElement || !iconElement || !titleElement || !uploadDateElement) {
				throw new Error("A result was missing required metadata.");
			}

			const title = titleElement.textContent?.trim() || "";
			const packageId = element.getAttribute("data-dt-pkg") || "";
			if(!title || !packageId) {
				throw new Error("A result was missing a title or package ID.");
			}

				const uploadDate = new Date(uploadDateElement.textContent?.trim()) || "";
			if (!uploadDate || isNaN(uploadDate.getTime())) {
				throw new Error("A result was missing a valid upload/release date.");
			}

			const iconUrl = iconElement.getAttribute("src") || "";
			const fullPageUrl = urlElement.getAttribute("href") || "";
			if (!iconUrl || !fullPageUrl) {
				throw new Error("A result was missing an icon URL or the full page URL.");
			}

			results.push(new ContentResult(title, packageId, uploadDate, iconUrl, this.BASE_URL + fullPageUrl));
		}

		return results;
	}
}