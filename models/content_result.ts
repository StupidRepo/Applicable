export class ContentResult {
	constructor(
		public app_title: string,
		public package_id: string,
		public modified_date: Date,
		public app_icon_url: string,
		public full_page_url: string
	) {}
}