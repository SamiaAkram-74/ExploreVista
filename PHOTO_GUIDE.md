# Real photographs (offline option)
No actual photos could be retrieved in the build environment. The original SVG illustrations remain visible until a real photo is supplied. These are illustrations, not photographs. Select actual photographs with permission to reuse, keep author/source/license information, and verify the location or vehicle depicted. Do not rename an SVG to JPG.

Save JPEG, PNG or WebP files under `public/images/`, then run `npm run photos:local` after setup, with the server stopped. It updates matching database records without deleting bookings. If a match is missing, the existing image remains unchanged. Use the admin editor to set any custom image path. No network is needed for local import. The previous `npm run photos` is optional and requires a working connection to Wikimedia/Wikipedia; review its results and credits before using them.

Folder naming: `destinations/<slug>.jpg`, `tour/<slug>.jpg`, `flight/<slug>.jpg`, `hotel/<slug>.jpg`, `car/<slug>.jpg`. Tours may reuse the destination photograph if a separate tour photo is not available. Flights also accept airline slugs, hotels accept property category slugs, and cars accept model slugs. These are sample properties and aircraft, not verified actual providers. Save a homepage image as `public/images/photos/hero.jpg` (create the photos folder if needed).

Destination slugs and suggested filenames:
- Hunza Valley: `hunza-valley.jpg`
- Skardu: `skardu.jpg`
- Murree: `murree.jpg`
- Swat: `swat.jpg`
- Naran: `naran.jpg`
- Islamabad: `islamabad.jpg`
- Lahore: `lahore.jpg`
- Karachi: `karachi.jpg`
- Multan: `multan.jpg`
- Bahawalpur: `bahawalpur.jpg`
- Chitral: `chitral.jpg`
- Gilgit: `gilgit.jpg`
- Peshawar: `peshawar.jpg`
- Quetta: `quetta.jpg`
- Gwadar: `gwadar.jpg`
- Paris: `paris.jpg`
- Bali: `bali.jpg`
- Dubai: `dubai.jpg`
- Interlaken: `interlaken.jpg`
- Maldives: `maldives.jpg`
- Istanbul: `istanbul.jpg`
- Tokyo: `tokyo.jpg`
- Cape Town: `cape-town.jpg`
- Rome: `rome.jpg`
- London: `london.jpg`
- Cairo: `cairo.jpg`
- Bangkok: `bangkok.jpg`
- New York: `new-york.jpg`
- Sydney: `sydney.jpg`
- Barcelona: `barcelona.jpg`

Example real-photo source pages (download manually after reviewing the author and license):
- Hunza / Attabad Lake: https://commons.wikimedia.org/wiki/File:Attabad_lake,_Hunza_Valley,_Pakistan.jpg
- Toyota Corolla: https://commons.wikimedia.org/wiki/File:Toyota_Corolla_Style_(2016_European_version).jpg
