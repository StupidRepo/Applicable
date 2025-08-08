import { assertEquals } from "@std/assert";
import { DOMParser } from "@b-fuse/deno-dom";
import {APKPureProvider} from "./providers/apkpure.ts";

Deno.test(function parseTest() {
    const html = `<div><p>Hello, World!</p></div>`;
    const doc = new DOMParser().parseFromString(html, "text/html");

    assertEquals(doc?.querySelector("p")?.textContent, "Hello, World!");
});

/**
 * Test for APKPureProvider's getResults method. Uses a static HTML file found in the test_assets directory.
 */
Deno.test(function apkPureProviderTest() {
    const apkPureProvider = new APKPureProvider();

    const html = Deno.readTextFileSync("test_assets/APKPure.html");
    const doc = new DOMParser().parseFromString(html, "text/html");

    const results = apkPureProvider.getResults(doc);
    if (results instanceof Error) {
        throw results;
    }

    assertEquals(results.length, 20, `Expected 20 results, but got ${results.length} instead.`);
});