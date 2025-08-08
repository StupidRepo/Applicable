import { HTMLDocument } from "@b-fuse/deno-dom";
import {ContentResult} from "../../models/content_result.ts";

export interface IProvider {
	get NAME(): string;

	/**
	 * Fetches HTML documents from the provider's source.
	 * @returns An array of `HTMLDocument`s.
	 */
	getDocuments(): Promise<Array<HTMLDocument>>;

	/**
	 * Parses the fetched content and extracts relevant information.
	 * @returns An array of `SearchContent`s or `FailReason`s.
	 * @param document - A HTML document to parse.
	 */
	getResults(document: HTMLDocument): Array<ContentResult> | Error;
}