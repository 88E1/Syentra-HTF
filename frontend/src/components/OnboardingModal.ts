import type { ManufacturerProfile } from "@/types";

const INDUSTRIES = [
  "Automotive Parts",
  "Electronics / Semiconductors",
  "Industrial Equipment",
  "Consumer Goods",
  "Pharmaceuticals",
  "Food & Beverage",
  "Chemicals",
  "Textiles & Apparel",
  "Aerospace & Defense",
  "Other",
];

const COUNTRIES: { code: string; name: string; region: string }[] = [
  // Americas
  { code: "US", name: "United States", region: "Americas" },
  { code: "CA", name: "Canada", region: "Americas" },
  { code: "MX", name: "Mexico", region: "Americas" },
  { code: "BR", name: "Brazil", region: "Americas" },
  { code: "AR", name: "Argentina", region: "Americas" },
  { code: "CL", name: "Chile", region: "Americas" },
  { code: "CO", name: "Colombia", region: "Americas" },
  { code: "PE", name: "Peru", region: "Americas" },
  { code: "VE", name: "Venezuela", region: "Americas" },
  { code: "EC", name: "Ecuador", region: "Americas" },
  { code: "BO", name: "Bolivia", region: "Americas" },
  { code: "PY", name: "Paraguay", region: "Americas" },
  { code: "UY", name: "Uruguay", region: "Americas" },
  { code: "GY", name: "Guyana", region: "Americas" },
  { code: "SR", name: "Suriname", region: "Americas" },
  { code: "PA", name: "Panama", region: "Americas" },
  { code: "CR", name: "Costa Rica", region: "Americas" },
  { code: "GT", name: "Guatemala", region: "Americas" },
  { code: "HN", name: "Honduras", region: "Americas" },
  { code: "SV", name: "El Salvador", region: "Americas" },
  { code: "NI", name: "Nicaragua", region: "Americas" },
  { code: "BZ", name: "Belize", region: "Americas" },
  { code: "CU", name: "Cuba", region: "Americas" },
  { code: "DO", name: "Dominican Republic", region: "Americas" },
  { code: "HT", name: "Haiti", region: "Americas" },
  { code: "JM", name: "Jamaica", region: "Americas" },
  { code: "TT", name: "Trinidad and Tobago", region: "Americas" },
  { code: "BS", name: "Bahamas", region: "Americas" },
  { code: "BB", name: "Barbados", region: "Americas" },
  // Europe
  { code: "GB", name: "United Kingdom", region: "Europe" },
  { code: "DE", name: "Germany", region: "Europe" },
  { code: "FR", name: "France", region: "Europe" },
  { code: "IT", name: "Italy", region: "Europe" },
  { code: "ES", name: "Spain", region: "Europe" },
  { code: "NL", name: "Netherlands", region: "Europe" },
  { code: "PL", name: "Poland", region: "Europe" },
  { code: "SE", name: "Sweden", region: "Europe" },
  { code: "CH", name: "Switzerland", region: "Europe" },
  { code: "AT", name: "Austria", region: "Europe" },
  { code: "BE", name: "Belgium", region: "Europe" },
  { code: "CZ", name: "Czech Republic", region: "Europe" },
  { code: "RO", name: "Romania", region: "Europe" },
  { code: "PT", name: "Portugal", region: "Europe" },
  { code: "DK", name: "Denmark", region: "Europe" },
  { code: "FI", name: "Finland", region: "Europe" },
  { code: "NO", name: "Norway", region: "Europe" },
  { code: "IE", name: "Ireland", region: "Europe" },
  { code: "GR", name: "Greece", region: "Europe" },
  { code: "HU", name: "Hungary", region: "Europe" },
  { code: "SK", name: "Slovakia", region: "Europe" },
  { code: "BG", name: "Bulgaria", region: "Europe" },
  { code: "HR", name: "Croatia", region: "Europe" },
  { code: "RS", name: "Serbia", region: "Europe" },
  { code: "SI", name: "Slovenia", region: "Europe" },
  { code: "LT", name: "Lithuania", region: "Europe" },
  { code: "LV", name: "Latvia", region: "Europe" },
  { code: "EE", name: "Estonia", region: "Europe" },
  { code: "LU", name: "Luxembourg", region: "Europe" },
  { code: "MT", name: "Malta", region: "Europe" },
  { code: "CY", name: "Cyprus", region: "Europe" },
  { code: "IS", name: "Iceland", region: "Europe" },
  { code: "AL", name: "Albania", region: "Europe" },
  { code: "BA", name: "Bosnia and Herzegovina", region: "Europe" },
  { code: "ME", name: "Montenegro", region: "Europe" },
  { code: "MK", name: "North Macedonia", region: "Europe" },
  { code: "MD", name: "Moldova", region: "Europe" },
  { code: "BY", name: "Belarus", region: "Europe" },
  { code: "RU", name: "Russia", region: "Europe" },
  { code: "UA", name: "Ukraine", region: "Europe" },
  { code: "GE", name: "Georgia", region: "Europe" },
  { code: "AM", name: "Armenia", region: "Europe" },
  { code: "AZ", name: "Azerbaijan", region: "Europe" },
  // Asia
  { code: "CN", name: "China", region: "Asia" },
  { code: "JP", name: "Japan", region: "Asia" },
  { code: "KR", name: "South Korea", region: "Asia" },
  { code: "TW", name: "Taiwan", region: "Asia" },
  { code: "IN", name: "India", region: "Asia" },
  { code: "VN", name: "Vietnam", region: "Asia" },
  { code: "TH", name: "Thailand", region: "Asia" },
  { code: "MY", name: "Malaysia", region: "Asia" },
  { code: "ID", name: "Indonesia", region: "Asia" },
  { code: "PH", name: "Philippines", region: "Asia" },
  { code: "SG", name: "Singapore", region: "Asia" },
  { code: "BD", name: "Bangladesh", region: "Asia" },
  { code: "PK", name: "Pakistan", region: "Asia" },
  { code: "LK", name: "Sri Lanka", region: "Asia" },
  { code: "NP", name: "Nepal", region: "Asia" },
  { code: "MM", name: "Myanmar", region: "Asia" },
  { code: "KH", name: "Cambodia", region: "Asia" },
  { code: "LA", name: "Laos", region: "Asia" },
  { code: "BN", name: "Brunei", region: "Asia" },
  { code: "MN", name: "Mongolia", region: "Asia" },
  { code: "KZ", name: "Kazakhstan", region: "Asia" },
  { code: "UZ", name: "Uzbekistan", region: "Asia" },
  { code: "TM", name: "Turkmenistan", region: "Asia" },
  { code: "KG", name: "Kyrgyzstan", region: "Asia" },
  { code: "TJ", name: "Tajikistan", region: "Asia" },
  { code: "AF", name: "Afghanistan", region: "Asia" },
  { code: "KP", name: "North Korea", region: "Asia" },
  // Middle East
  { code: "AE", name: "UAE", region: "Middle East" },
  { code: "SA", name: "Saudi Arabia", region: "Middle East" },
  { code: "TR", name: "Turkey", region: "Middle East" },
  { code: "IL", name: "Israel", region: "Middle East" },
  { code: "EG", name: "Egypt", region: "Middle East" },
  { code: "QA", name: "Qatar", region: "Middle East" },
  { code: "KW", name: "Kuwait", region: "Middle East" },
  { code: "OM", name: "Oman", region: "Middle East" },
  { code: "BH", name: "Bahrain", region: "Middle East" },
  { code: "JO", name: "Jordan", region: "Middle East" },
  { code: "LB", name: "Lebanon", region: "Middle East" },
  { code: "IQ", name: "Iraq", region: "Middle East" },
  { code: "IR", name: "Iran", region: "Middle East" },
  { code: "SY", name: "Syria", region: "Middle East" },
  { code: "YE", name: "Yemen", region: "Middle East" },
  { code: "PS", name: "Palestine", region: "Middle East" },
  // Africa
  { code: "ZA", name: "South Africa", region: "Africa" },
  { code: "NG", name: "Nigeria", region: "Africa" },
  { code: "KE", name: "Kenya", region: "Africa" },
  { code: "ET", name: "Ethiopia", region: "Africa" },
  { code: "GH", name: "Ghana", region: "Africa" },
  { code: "TZ", name: "Tanzania", region: "Africa" },
  { code: "UG", name: "Uganda", region: "Africa" },
  { code: "DZ", name: "Algeria", region: "Africa" },
  { code: "MA", name: "Morocco", region: "Africa" },
  { code: "TN", name: "Tunisia", region: "Africa" },
  { code: "LY", name: "Libya", region: "Africa" },
  { code: "SD", name: "Sudan", region: "Africa" },
  { code: "AO", name: "Angola", region: "Africa" },
  { code: "MZ", name: "Mozambique", region: "Africa" },
  { code: "MG", name: "Madagascar", region: "Africa" },
  { code: "CM", name: "Cameroon", region: "Africa" },
  { code: "CI", name: "Côte d'Ivoire", region: "Africa" },
  { code: "SN", name: "Senegal", region: "Africa" },
  { code: "ZM", name: "Zambia", region: "Africa" },
  { code: "ZW", name: "Zimbabwe", region: "Africa" },
  { code: "BW", name: "Botswana", region: "Africa" },
  { code: "NA", name: "Namibia", region: "Africa" },
  { code: "RW", name: "Rwanda", region: "Africa" },
  { code: "MW", name: "Malawi", region: "Africa" },
  { code: "ML", name: "Mali", region: "Africa" },
  { code: "BF", name: "Burkina Faso", region: "Africa" },
  { code: "NE", name: "Niger", region: "Africa" },
  { code: "TD", name: "Chad", region: "Africa" },
  { code: "SO", name: "Somalia", region: "Africa" },
  { code: "CG", name: "Republic of the Congo", region: "Africa" },
  { code: "CD", name: "DR Congo", region: "Africa" },
  { code: "GA", name: "Gabon", region: "Africa" },
  { code: "GQ", name: "Equatorial Guinea", region: "Africa" },
  { code: "MU", name: "Mauritius", region: "Africa" },
  { code: "ER", name: "Eritrea", region: "Africa" },
  { code: "DJ", name: "Djibouti", region: "Africa" },
  { code: "SL", name: "Sierra Leone", region: "Africa" },
  { code: "LR", name: "Liberia", region: "Africa" },
  { code: "GM", name: "Gambia", region: "Africa" },
  { code: "GN", name: "Guinea", region: "Africa" },
  { code: "GW", name: "Guinea-Bissau", region: "Africa" },
  { code: "TG", name: "Togo", region: "Africa" },
  { code: "BJ", name: "Benin", region: "Africa" },
  { code: "MR", name: "Mauritania", region: "Africa" },
  { code: "SS", name: "South Sudan", region: "Africa" },
  { code: "CF", name: "Central African Republic", region: "Africa" },
  { code: "BI", name: "Burundi", region: "Africa" },
  { code: "LS", name: "Lesotho", region: "Africa" },
  { code: "SZ", name: "Eswatini", region: "Africa" },
  // Oceania
  { code: "AU", name: "Australia", region: "Oceania" },
  { code: "NZ", name: "New Zealand", region: "Oceania" },
  { code: "PG", name: "Papua New Guinea", region: "Oceania" },
  { code: "FJ", name: "Fiji", region: "Oceania" },
  { code: "WS", name: "Samoa", region: "Oceania" },
  { code: "TO", name: "Tonga", region: "Oceania" },
  { code: "VU", name: "Vanuatu", region: "Oceania" },
  { code: "SB", name: "Solomon Islands", region: "Oceania" },
];

const STORAGE_KEY = "manufacturer-profile";

const STYLES = `
<style>
.onboarding-overlay {
  position: fixed; inset: 0; z-index: 10000;
  background: rgba(0,0,0,0.5);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  display: flex; align-items: center; justify-content: center;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', system-ui, sans-serif;
}
.onboarding-card {
  background: #111; border: 1px solid #333; border-radius: 8px;
  max-width: 700px; width: 95%; max-height: 90vh; overflow-y: auto;
  padding: 32px; color: #e0e0e0;
}
.onboarding-title {
  font-size: 18px; font-weight: 600; margin: 0 0 4px 0; color: #fff;
}
.onboarding-subtitle {
  font-size: 12px; color: #888; margin: 0 0 24px 0;
}
.onboarding-steps {
  display: flex; gap: 8px; margin-bottom: 24px;
}
.onboarding-step-dot {
  width: 32px; height: 3px; border-radius: 2px; background: #333;
  transition: background 0.3s;
}
.onboarding-step-dot.active { background: #3a7bd5; }
.onboarding-step-dot.done { background: #5cb87a; }
.onboarding-label {
  font-size: 13px; color: #ccc; margin-bottom: 12px; font-weight: 500;
}
.onboarding-industry-grid {
  display: grid; grid-template-columns: repeat(2, 1fr); gap: 8px;
  margin-bottom: 16px;
}
.onboarding-industry-btn {
  background: #1a1a1a; border: 1px solid #333; border-radius: 4px;
  color: #ccc; padding: 10px 12px; cursor: pointer; font-size: 12px;
  font-family: inherit; transition: all 0.15s; text-align: left;
}
.onboarding-industry-btn:hover { border-color: #555; background: #222; }
.onboarding-industry-btn.selected {
  border-color: #3a7bd5; background: #162640; color: #7ab0e0;
}
.onboarding-products-input {
  width: 100%; background: #1a1a1a; border: 1px solid #333;
  border-radius: 4px; color: #e0e0e0; padding: 10px 12px;
  font-size: 12px; font-family: inherit; box-sizing: border-box;
  margin-top: 12px;
}
.onboarding-products-input::placeholder { color: #555; }
.onboarding-products-input:focus { outline: none; border-color: #3a7bd5; }
.onboarding-search {
  width: 100%; background: #1a1a1a; border: 1px solid #333;
  border-radius: 4px; color: #e0e0e0; padding: 8px 12px;
  font-size: 12px; font-family: inherit; box-sizing: border-box;
  margin-bottom: 8px;
}
.onboarding-search::placeholder { color: #555; }
.onboarding-search:focus { outline: none; border-color: #3a7bd5; }
.onboarding-country-list {
  max-height: 280px; overflow-y: auto; border: 1px solid #333;
  border-radius: 4px; background: #0d0d0d; scrollbar-width: thin;
}
.onboarding-country-item {
  display: flex; align-items: center; padding: 8px 12px;
  cursor: pointer; border-bottom: 1px solid #1a1a1a;
  transition: background 0.1s; font-size: 12px;
}
.onboarding-country-item:hover { background: #1a1a1a; }
.onboarding-country-item.selected { background: #162640; }
.onboarding-country-check {
  width: 14px; height: 14px; border: 1px solid #555; border-radius: 2px;
  margin-right: 10px; display: flex; align-items: center; justify-content: center;
  flex-shrink: 0; font-size: 10px;
}
.onboarding-country-item.selected .onboarding-country-check {
  background: #3a7bd5; border-color: #3a7bd5; color: #fff;
}
.onboarding-country-region {
  font-size: 10px; color: #666; margin-left: auto;
}
.onboarding-selected-tags {
  display: flex; flex-wrap: wrap; gap: 5px; margin-top: 8px; min-height: 28px;
}
.onboarding-tag {
  background: #162640; color: #7ab0e0; padding: 2px 8px;
  border-radius: 3px; font-size: 10px; display: flex;
  align-items: center; gap: 4px;
}
.onboarding-tag-remove {
  cursor: pointer; color: #3a7bd5; font-size: 12px; line-height: 1;
}
.onboarding-tag-remove:hover { color: #d04848; }
.onboarding-nav {
  display: flex; justify-content: space-between; margin-top: 24px;
  padding-top: 16px; border-top: 1px solid #222;
}
.onboarding-btn {
  padding: 8px 24px; border-radius: 4px; border: 1px solid #333;
  font-size: 12px; font-family: inherit; cursor: pointer;
  transition: all 0.15s;
}
.onboarding-btn-back {
  background: transparent; color: #888;
}
.onboarding-btn-back:hover { color: #ccc; border-color: #555; }
.onboarding-btn-next {
  background: #3a7bd5; color: #fff; border-color: #3a7bd5;
}
.onboarding-btn-next:hover { background: #2e6bc0; }
.onboarding-btn-next:disabled {
  background: #333; color: #666; border-color: #333; cursor: not-allowed;
}
.onboarding-source-label { color: #c08840; }
.onboarding-dest-label { color: #3a7bd5; }
.onboarding-close {
  position: absolute; top: 16px; right: 16px;
  background: none; border: 1px solid #333; border-radius: 4px;
  color: #888; font-size: 18px; width: 32px; height: 32px;
  display: flex; align-items: center; justify-content: center;
  cursor: pointer; font-family: inherit; transition: all 0.15s;
  line-height: 1;
}
.onboarding-close:hover { border-color: #d04848; color: #d04848; }
.onboarding-textarea {
  width: 100%; background: #1a1a1a; border: 1px solid #333;
  border-radius: 4px; color: #e0e0e0; padding: 12px;
  font-size: 12px; font-family: inherit; box-sizing: border-box;
  min-height: 120px; resize: vertical; line-height: 1.5;
}
.onboarding-textarea::placeholder { color: #555; }
.onboarding-textarea:focus { outline: none; border-color: #3a7bd5; }
.onboarding-hint {
  font-size: 10px; color: #666; margin-top: 8px; line-height: 1.4;
}
.onboarding-dropzone {
  border: 2px dashed #333; border-radius: 6px; padding: 20px;
  text-align: center; cursor: pointer; transition: all 0.2s;
  margin-bottom: 12px; background: #111;
}
.onboarding-dropzone:hover { border-color: #3a7bd5; background: #0e1a2a; }
.onboarding-dropzone.dragover { border-color: #3a7bd5; background: #162640; }
.onboarding-dropzone-label {
  font-size: 12px; color: #888; pointer-events: none;
}
.onboarding-dropzone-label strong { color: #3a7bd5; }
.onboarding-dropzone-sub {
  font-size: 10px; color: #555; margin-top: 4px; pointer-events: none;
}
.onboarding-pdf-file {
  display: flex; align-items: center; gap: 8px; padding: 8px 12px;
  background: #162640; border: 1px solid #1e3a58; border-radius: 4px;
  margin-bottom: 12px; font-size: 11px; color: #7ab0e0;
}
.onboarding-pdf-icon { font-size: 16px; flex-shrink: 0; }
.onboarding-pdf-name { flex: 1; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.onboarding-pdf-remove {
  background: none; border: none; color: #d04848; cursor: pointer;
  font-size: 14px; padding: 0 4px; font-family: inherit; line-height: 1;
}
.onboarding-pdf-remove:hover { color: #ff5555; }
.onboarding-country-single {
  max-height: 220px; overflow-y: auto; border: 1px solid #333;
  border-radius: 4px; background: #0d0d0d; scrollbar-width: thin;
}
.onboarding-country-single .onboarding-country-item.selected {
  background: #141e18;
}
.onboarding-country-single .onboarding-country-item.selected .onboarding-country-check {
  background: #5cb87a; border-color: #5cb87a; color: #fff;
}

/* Light mode */
[data-theme="light"] .onboarding-overlay { background: rgba(255,255,255,0.3); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); }
[data-theme="light"] .onboarding-card {
  background: #ffffff; border-color: #d0d4dc; color: #1a1e2c;
  box-shadow: 0 8px 32px rgba(0,0,0,0.12);
}
[data-theme="light"] .onboarding-title { color: #1a1e2c; }
[data-theme="light"] .onboarding-subtitle { color: #6a6e7c; }
[data-theme="light"] .onboarding-step-dot { background: #e0e2e8; }
[data-theme="light"] .onboarding-step-dot.active { background: #2b6cb0; }
[data-theme="light"] .onboarding-step-dot.done { background: #15803d; }
[data-theme="light"] .onboarding-label { color: #1a1e2c; }
[data-theme="light"] .onboarding-industry-btn {
  background: #f4f5f7; border-color: #d0d4dc; color: #4a4e5c;
}
[data-theme="light"] .onboarding-industry-btn:hover { border-color: #a0a4b0; background: #eef0f4; }
[data-theme="light"] .onboarding-industry-btn.selected {
  border-color: #2b6cb0; background: #e8f0fe; color: #1e5a9e;
}
[data-theme="light"] .onboarding-products-input,
[data-theme="light"] .onboarding-search,
[data-theme="light"] .onboarding-textarea {
  background: #f4f5f7; border-color: #d0d4dc; color: #1a1e2c;
}
[data-theme="light"] .onboarding-products-input::placeholder,
[data-theme="light"] .onboarding-search::placeholder,
[data-theme="light"] .onboarding-textarea::placeholder { color: #a0a4b0; }
[data-theme="light"] .onboarding-products-input:focus,
[data-theme="light"] .onboarding-search:focus,
[data-theme="light"] .onboarding-textarea:focus { border-color: #2b6cb0; }
[data-theme="light"] .onboarding-country-list,
[data-theme="light"] .onboarding-country-single {
  border-color: #d0d4dc; background: #fafbfc;
}
[data-theme="light"] .onboarding-country-item { border-bottom-color: #e0e2e8; color: #1a1e2c; }
[data-theme="light"] .onboarding-country-item:hover { background: #f0f2f5; }
[data-theme="light"] .onboarding-country-item.selected { background: #e8f0fe; }
[data-theme="light"] .onboarding-country-check { border-color: #c0c4cc; }
[data-theme="light"] .onboarding-country-item.selected .onboarding-country-check {
  background: #2b6cb0; border-color: #2b6cb0;
}
[data-theme="light"] .onboarding-country-region { color: #8a8e9c; }
[data-theme="light"] .onboarding-tag {
  background: #e8f0fe; color: #1e5a9e;
}
[data-theme="light"] .onboarding-tag-remove { color: #2b6cb0; }
[data-theme="light"] .onboarding-tag-remove:hover { color: #d04848; }
[data-theme="light"] .onboarding-nav { border-top-color: #e0e2e8; }
[data-theme="light"] .onboarding-btn { border-color: #d0d4dc; }
[data-theme="light"] .onboarding-btn-back { color: #6a6e7c; }
[data-theme="light"] .onboarding-btn-back:hover { color: #1a1e2c; border-color: #a0a4b0; }
[data-theme="light"] .onboarding-btn-next { background: #2b6cb0; border-color: #2b6cb0; }
[data-theme="light"] .onboarding-btn-next:hover { background: #1e5a9e; }
[data-theme="light"] .onboarding-btn-next:disabled { background: #e0e2e8; color: #a0a4b0; border-color: #e0e2e8; }
[data-theme="light"] .onboarding-close { border-color: #d0d4dc; color: #6a6e7c; }
[data-theme="light"] .onboarding-close:hover { border-color: #d04848; color: #d04848; }
[data-theme="light"] .onboarding-source-label { color: #b45309; }
[data-theme="light"] .onboarding-dest-label { color: #2b6cb0; }
[data-theme="light"] .onboarding-hint { color: #8a8e9c; }
[data-theme="light"] .onboarding-dropzone {
  border-color: #d0d4dc; background: #f8f9fb;
}
[data-theme="light"] .onboarding-dropzone:hover { border-color: #2b6cb0; background: #eef4fc; }
[data-theme="light"] .onboarding-dropzone.dragover { border-color: #2b6cb0; background: #e0ecf8; }
[data-theme="light"] .onboarding-dropzone-label { color: #6a6e7c; }
[data-theme="light"] .onboarding-dropzone-label strong { color: #2b6cb0; }
[data-theme="light"] .onboarding-dropzone-sub { color: #a0a4b0; }
[data-theme="light"] .onboarding-pdf-file {
  background: #e8f0fe; border-color: #c4d8f0; color: #1e5a9e;
}
[data-theme="light"] .onboarding-pdf-remove { color: #d04848; }
[data-theme="light"] .onboarding-pdf-remove:hover { color: #b02020; }
[data-theme="light"] .onboarding-country-single .onboarding-country-item.selected { background: #e8f5e8; }
[data-theme="light"] .onboarding-country-single .onboarding-country-item.selected .onboarding-country-check {
  background: #15803d; border-color: #15803d;
}
</style>
`;

export class OnboardingModal {
  private overlay: HTMLElement | null = null;
  private step = 1;
  private industry = "";
  private products = "";
  private destinationCountries: string[] = [];
  private sourceCountries: string[] = [];
  private pdfFileName = "";
  private pdfText = "";
  private operatingCountry = "";
  private additionalInfo = "";
  private onComplete: ((profile: ManufacturerProfile) => void) | null = null;

  static hasProfile(): boolean {
    return !!localStorage.getItem(STORAGE_KEY);
  }

  static getProfile(): ManufacturerProfile | null {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  show(onComplete?: (profile: ManufacturerProfile) => void): void {
    this.onComplete = onComplete ?? null;
    this.industry = "";
    this.products = "";
    this.destinationCountries = [];
    this.sourceCountries = [];
    this.operatingCountry = "";
    this.additionalInfo = "";
    this.pdfFileName = "";
    this.pdfText = "";
    this.step = 1;
    this.render();
  }

  hide(): void {
    this.overlay?.remove();
    this.overlay = null;
  }

  private render(): void {
    if (!this.overlay) {
      this.overlay = document.createElement("div");
      document.body.appendChild(this.overlay);
    }

    const canClose = OnboardingModal.hasProfile();
    this.overlay.innerHTML =
      STYLES +
      `
      <div class="onboarding-overlay">
        <div class="onboarding-card" style="position:relative;">
          ${canClose ? '<button class="onboarding-close" id="onboardingClose">&times;</button>' : ""}
          <h2 class="onboarding-title">Synetra</h2>
          <p class="onboarding-subtitle">Configure your operational profile so the AI agent can personalize risk monitoring to your supply chain.</p>
          <div class="onboarding-steps">
            ${[1, 2, 3, 4, 5].map((s) => `<div class="onboarding-step-dot ${this.step === s ? "active" : this.step > s ? "done" : ""}"></div>`).join("")}
          </div>
          ${this.step === 1 ? this.renderStep1() : this.step === 2 ? this.renderStep2() : this.step === 3 ? this.renderStep3() : this.step === 4 ? this.renderStep4() : this.renderStep5()}
        </div>
      </div>
    `;

    this.attachListeners();
  }

  private renderStep1(): string {
    return `
      <div class="onboarding-label">What do you manufacture?</div>
      <div class="onboarding-industry-grid">
        ${INDUSTRIES.map(
          (ind) => `
          <button class="onboarding-industry-btn ${this.industry === ind ? "selected" : ""}"
                  data-industry="${ind}">${ind}</button>
        `,
        ).join("")}
      </div>
      <input class="onboarding-products-input" id="productsInput"
             placeholder="Specify your products (e.g., ECU housings, sensor brackets)"
             value="${this.products}">
      <div class="onboarding-nav">
        <div></div>
        <button class="onboarding-btn onboarding-btn-next" id="nextBtn"
                ${!this.industry ? "disabled" : ""}>Next</button>
      </div>
    `;
  }

  private renderStep2(): string {
    return `
      <div class="onboarding-label"><span class="onboarding-dest-label">Step 2:</span> What countries do you ship your goods to?</div>
      ${this.renderCountrySelector(this.destinationCountries, "dest")}
      <div class="onboarding-nav">
        <button class="onboarding-btn onboarding-btn-back" id="backBtn">Back</button>
        <button class="onboarding-btn onboarding-btn-next" id="nextBtn"
                ${this.destinationCountries.length === 0 ? "disabled" : ""}>Next</button>
      </div>
    `;
  }

  private renderStep3(): string {
    return `
      <div class="onboarding-label"><span class="onboarding-source-label">Step 3:</span> What countries do you source supplies from?</div>
      ${this.renderCountrySelector(this.sourceCountries, "source")}
      <div class="onboarding-nav">
        <button class="onboarding-btn onboarding-btn-back" id="backBtn">Back</button>
        <button class="onboarding-btn onboarding-btn-next" id="nextBtn"
                ${this.sourceCountries.length === 0 ? "disabled" : ""}>Next</button>
      </div>
    `;
  }

  private renderStep4(): string {
    return `
      <div class="onboarding-label" style="color:#44cc88;">Step 4: Where is your manufacturing operation based?</div>
      <input class="onboarding-search" id="countrySearch" placeholder="Search countries...">
      <div class="onboarding-country-single" id="countryList">
        ${COUNTRIES.map(
          (c) => `
          <div class="onboarding-country-item ${this.operatingCountry === c.code ? "selected" : ""}"
               data-code="${c.code}" data-type="operating">
            <span class="onboarding-country-check">${this.operatingCountry === c.code ? "✓" : ""}</span>
            <span>${c.name}</span>
            <span class="onboarding-country-region">${c.region}</span>
          </div>
        `,
        ).join("")}
      </div>
      ${this.operatingCountry ? `<div class="onboarding-selected-tags"><span class="onboarding-tag" style="background:#1a3a22;color:#88ddaa;">${COUNTRIES.find((c) => c.code === this.operatingCountry)?.name ?? this.operatingCountry}</span></div>` : ""}
      <div class="onboarding-nav">
        <button class="onboarding-btn onboarding-btn-back" id="backBtn">Back</button>
        <button class="onboarding-btn onboarding-btn-next" id="nextBtn"
                ${!this.operatingCountry ? "disabled" : ""}>Next</button>
      </div>
    `;
  }

  private renderStep5(): string {
    const pdfHtml = this.pdfFileName
      ? `<div class="onboarding-pdf-file">
           <span class="onboarding-pdf-icon">PDF</span>
           <span class="onboarding-pdf-name">${this.pdfFileName}</span>
           <button class="onboarding-pdf-remove" id="pdfRemove">&times;</button>
         </div>`
      : `<div class="onboarding-dropzone" id="pdfDropzone">
           <input type="file" id="pdfFileInput" accept=".pdf" style="display:none;">
           <div class="onboarding-dropzone-label"><strong>Drop a PDF here</strong> or click to browse</div>
           <div class="onboarding-dropzone-sub">Upload a company profile, supplier list, or risk report</div>
         </div>`;

    return `
      <div class="onboarding-label" style="color:#cc88ff;">Step 5: Additional Company Context</div>
      <p style="font-size:12px;color:#888;margin:0 0 12px 0;">Share any relevant details so the agent can give you more precise risk assessments. All fields are optional.</p>
      ${pdfHtml}
      <textarea class="onboarding-textarea" id="additionalInfoInput"
                placeholder="Examples:&#10;• Annual revenue: ~$50M&#10;• 3 factories, 120 employees&#10;• Key supplier contract renewal in Q3&#10;• Expanding into European market next year&#10;• Single-source dependency on Taiwan for chip packaging">${this.additionalInfo}</textarea>
      <div class="onboarding-hint">This info stays on your device and is only sent to the AI agent for personalized analysis.</div>
      <div class="onboarding-nav">
        <button class="onboarding-btn onboarding-btn-back" id="backBtn">Back</button>
        <button class="onboarding-btn onboarding-btn-next" id="nextBtn">Finish Setup</button>
      </div>
    `;
  }

  private renderCountrySelector(selected: string[], type: string): string {
    return `
      <input class="onboarding-search" id="countrySearch" placeholder="Search countries...">
      <div class="onboarding-selected-tags" id="selectedTags">
        ${selected
          .map((code) => {
            const c = COUNTRIES.find((c) => c.code === code);
            return c
              ? `<span class="onboarding-tag">${c.name}<span class="onboarding-tag-remove" data-code="${code}" data-type="${type}">&times;</span></span>`
              : "";
          })
          .join("")}
      </div>
      <div class="onboarding-country-list" id="countryList">
        ${COUNTRIES.map(
          (c) => `
          <div class="onboarding-country-item ${selected.includes(c.code) ? "selected" : ""}"
               data-code="${c.code}" data-type="${type}">
            <span class="onboarding-country-check">${selected.includes(c.code) ? "✓" : ""}</span>
            <span>${c.name}</span>
            <span class="onboarding-country-region">${c.region}</span>
          </div>
        `,
        ).join("")}
      </div>
    `;
  }

  private attachListeners(): void {
    if (!this.overlay) return;

    this.overlay
      .querySelector("#onboardingClose")
      ?.addEventListener("click", () => {
        this.hide();
      });

    this.overlay.querySelectorAll(".onboarding-industry-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        this.industry = (btn as HTMLElement).dataset.industry ?? "";
        this.render();
      });
    });

    const productsInput = this.overlay.querySelector(
      "#productsInput",
    ) as HTMLInputElement | null;
    productsInput?.addEventListener("input", () => {
      this.products = productsInput.value;
    });

    const searchInput = this.overlay.querySelector(
      "#countrySearch",
    ) as HTMLInputElement | null;
    searchInput?.addEventListener("input", () => {
      const q = searchInput.value.toLowerCase();
      this.overlay
        ?.querySelectorAll(".onboarding-country-item")
        .forEach((el) => {
          const name =
            el.querySelector("span:nth-child(2)")?.textContent?.toLowerCase() ??
            "";
          (el as HTMLElement).style.display = name.includes(q) ? "" : "none";
        });
    });

    this.overlay.querySelectorAll(".onboarding-country-item").forEach((el) => {
      el.addEventListener("click", () => {
        const code = (el as HTMLElement).dataset.code ?? "";
        const type = (el as HTMLElement).dataset.type ?? "";
        if (type === "operating") {
          this.operatingCountry = this.operatingCountry === code ? "" : code;
        } else {
          const arr =
            type === "source"
              ? this.sourceCountries
              : this.destinationCountries;
          const idx = arr.indexOf(code);
          if (idx >= 0) arr.splice(idx, 1);
          else arr.push(code);
        }
        this.render();
      });
    });

    this.overlay.querySelectorAll(".onboarding-tag-remove").forEach((el) => {
      el.addEventListener("click", (e) => {
        e.stopPropagation();
        const code = (el as HTMLElement).dataset.code ?? "";
        const type = (el as HTMLElement).dataset.type ?? "";
        const arr =
          type === "source" ? this.sourceCountries : this.destinationCountries;
        const idx = arr.indexOf(code);
        if (idx >= 0) arr.splice(idx, 1);
        this.render();
      });
    });

    const dropzone = this.overlay.querySelector("#pdfDropzone") as HTMLElement | null;
    const fileInput = this.overlay.querySelector("#pdfFileInput") as HTMLInputElement | null;
    if (dropzone && fileInput) {
      dropzone.addEventListener("click", () => fileInput.click());
      dropzone.addEventListener("dragover", (e) => { e.preventDefault(); dropzone.classList.add("dragover"); });
      dropzone.addEventListener("dragleave", () => dropzone.classList.remove("dragover"));
      dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone.classList.remove("dragover");
        const file = (e as DragEvent).dataTransfer?.files[0];
        if (file && file.type === "application/pdf") this.handlePdfFile(file);
      });
      fileInput.addEventListener("change", () => {
        const file = fileInput.files?.[0];
        if (file) this.handlePdfFile(file);
      });
    }

    this.overlay.querySelector("#pdfRemove")?.addEventListener("click", () => {
      this.pdfFileName = "";
      this.pdfText = "";
      this.render();
    });

    const additionalInput = this.overlay.querySelector(
      "#additionalInfoInput",
    ) as HTMLTextAreaElement | null;
    additionalInput?.addEventListener("input", () => {
      this.additionalInfo = additionalInput.value;
    });

    this.overlay.querySelector("#nextBtn")?.addEventListener("click", () => {
      if (this.step < 5) {
        this.step++;
        this.render();
      } else {
        this.finish();
      }
    });

    this.overlay.querySelector("#backBtn")?.addEventListener("click", () => {
      if (this.step > 1) {
        this.step--;
        this.render();
      }
    });
  }

  private handlePdfFile(file: File): void {
    this.pdfFileName = file.name;
    const reader = new FileReader();
    reader.onload = () => {
      const bytes = new Uint8Array(reader.result as ArrayBuffer);
      const raw = Array.from(bytes)
        .map((b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : " "))
        .join("");
      const textBlocks: string[] = [];
      const btRegex = /BT\s([\s\S]*?)ET/g;
      let m: RegExpExecArray | null;
      while ((m = btRegex.exec(raw)) !== null) {
        const tjMatches = m[1].match(/\(([^)]*)\)/g);
        if (tjMatches) {
          textBlocks.push(
            tjMatches.map((t) => t.slice(1, -1)).join(""),
          );
        }
      }
      let text = textBlocks.join("\n").replace(/\s+/g, " ").trim();
      if (!text) {
        text = raw
          .replace(/[^\x20-\x7E\n]/g, " ")
          .replace(/\s{3,}/g, "\n")
          .replace(/\n{2,}/g, "\n")
          .trim()
          .slice(0, 5000);
      }
      this.pdfText = text.slice(0, 10000);
      this.render();
    };
    reader.readAsArrayBuffer(file);
  }

  private finish(): void {
    const profile: ManufacturerProfile = {
      industry: this.industry,
      products: this.products,
      destinationCountries: [...this.destinationCountries],
      sourceCountries: [...this.sourceCountries],
      operatingCountry: this.operatingCountry,
      additionalInfo: this.additionalInfo,
      pdfFileName: this.pdfFileName || undefined,
      pdfText: this.pdfText || undefined,
      createdAt: new Date().toISOString(),
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));

    fetch("/api/manufacturer/profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(profile),
    }).catch(() => {
      /* backend may not be running yet */
    });

    document.dispatchEvent(
      new CustomEvent("profile-updated", { detail: profile }),
    );

    this.onComplete?.(profile);
    this.hide();
  }
}
