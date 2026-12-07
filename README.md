# uic-918-3.js

[![TypeScript](https://img.shields.io/badge/%3C%2F%3E-TypeScript-%230074c1.svg)](https://www.typescriptlang.org/)
![Build Status](https://github.com/justusjonas74/uic-918-3/actions/workflows/node.js.yml/badge.svg)
[![npm version](https://badge.fury.io/js/uic-918-3.svg)](https://badge.fury.io/js/uic-918-3)
[![Checked with Biome](https://img.shields.io/badge/Checked_with-Biome-60a5fa?style=flat&logo=biome)](https://biomejs.dev)

A Node.js package written in Typescript for decoding and parsing barcodes according to the "UIC 918.3" specification, which is commonly used on Print and Mobile Tickets from public transport companies (e.g. Deutsche Bahn).

## Installation

To install the latest released version:

```bash
# Install as a dependency
npm install uic-918-3

# Install as a CLI tool
npm install -g uic-918-3
```

Or checkout the main branch on GitHub:

```bash
git clone https://github.com/justusjonas74/uic-918-3.git
cd uic-918-3

# If you have Nix and direnv installed, the environment will be set up automatically.
# Otherwise, ensure you have node, pnpm, emscripten, and asn1c installed.
pnpm install
```

## Usage (CLI)

```bash
# Parse a ticket barcode from an image file:
uic918 image path/to/your/file.png

# To check the signature included in the ticket barcode:
uic918 image --verifySignature path/to/your/file.png

# Parse raw hex-encoded barcode data (with or without 0x prefix):
uic918 hexdata 2355543031...
uic918 hexdata --verifySignature 0x2355543031...

# Or pipe raw hex data via stdin:
echo "2355543031..." | uic918 hexdata -

# Import one or more custom certificates (PEM format) into keys.json:
uic918 certificate add foo.pem
uic918 certificate add /home/foo/foo.pem
uic918 certificate add foo.pem bar.pem
uic918 certificate add ./folder-with-pem-files/

# List all certificates inside keys.json:
uic918 certificate list

# Show detailed information for a specific certificate:
uic918 certificate show 1080:8
```

## Usage (Library)

```javascript
import { readBarcode } from 'uic-918-3';

// Input could be a string with path to image...
const image = '/path/to/your/file.png';
// ... or a Buffer object with an image
const image_as_buffer = fs.readFileSync('/path/to/your/file.png');

readBarcode('foo.png')
  .then((ticket) => console.log(ticket))
  .catch((error) => console.error(error));
```

### Reading Raw Hex Data or Buffers

If you already have the raw barcode payload as a hex string or binary `Buffer`/`Uint8Array` (without scanning an image), use `readHexBarcode`:

```javascript
import { readHexBarcode } from 'uic-918-3';

// Hex string (with or without 0x prefix, optional whitespace/colon/dash separators):
const ticketFromHex = await readHexBarcode('0x2355543031...', { verifySignature: true });

// Or a Buffer / Uint8Array:
const hexBuffer = Buffer.from('2355543031...', 'hex');
const ticketFromBuffer = await readHexBarcode(hexBuffer, { verifySignature: true });
```

### Importing Custom Certificates

You can import custom certificates programmatically using the exported `addCertificate` function. It supports file paths, directories, raw PEM string contents, or buffers:

```javascript
import { addCertificate } from 'uic-918-3';

// Import a single certificate by file path:
addCertificate('path/to/foo.pem');

// Import multiple certificates by file path:
addCertificate(['path/to/foo.pem', 'path/to/bar.pem']);

// Import raw PEM content (as string or Buffer):
const pemContent = fs.readFileSync('path/to/foo.pem', 'utf-8');
const pemBuffer = fs.readFileSync('path/to/bar.pem');
addCertificate([pemContent, pemBuffer]);
```

Manually imported certificates will be preserved in `keys.json` when the postinstall script runs or updates central certificates.

### Options

Following options are available:

```javascript
import { readBarcode } from 'uic-918-3';

const image = '/path/to/your/file.png';
const options = {
  verifySignature: true // Verify the signature included in the ticket barcode with a public key set from a Public Key Infrastructure (PKI). The PKI url is set inside './lib/cert_url.json'. Default is 'false'.
};

uic.readBarcode(image, options).then((ticket) => {
  console.log(ticket.validityOfSignature); // Returns "VALID", "INVALID" or "Public Key not found"
  // ticket.isSignatureValid is deprecated. Use validityOfSignature instead.
});
//
```

### Returning object

The returning object consists of (among other things) one or more `TicketDataContainers` which hold ticket data for different purposes. The most interesting containers are:

- `**U_HEAD**` The ticket header ...
- `**U_TLAY**` A representation of the informations which are printed on the ticket.
- `**0080BL**` A specific container on tickets from Deutsche Bahn. Consists of all relevant information which will be used for proof-of-payment checks on the train.
- `**0080VU**` A specific container on (some) tickets from Deutsche Bahn. This container is used on products, which are also accepted by other carriers, especially (local) public transport companies. Get more information about this container [here](https://www.bahn.de/vdv-barcode).

### U_FLEX via WebAssembly

Experimental support for the new U_FLEX container is provided through a WebAssembly decoder that is generated from the official ASN.1 schema. The workflow is:

1. Install the native toolchain once on your machine (tested with `asn1c >= 0.9.29`, `emscripten >= 3.1`). On macOS that could look like:

   ```bash
   brew install asn1c emscripten
   ```
2. Build the decoder artifacts (downloads the schema if necessary, runs `asn1c`, and compiles the C bridge with Emscripten):

   ```bash
   pnpm run build:uflex-wasm
   ```

   The resulting `wasm/u_flex_decoder.{js,wasm}` files are bundled automatically with the npm package.
3. Use the high-level API:

   ```ts
   import { parseUFLEX, type UFLEXTicket } from 'uic-918-3';

   const ticket: UFLEXTicket = await parseUFLEX(hexPayloadFromBarcode);
   console.log(ticket.issuingDetail.issuingYear, ticket.travelerDetail?.traveler?.length);
   ```

The native decoder serializes the ASN.1 structure as canonical XER (XML), so even older `asn1c` versions without JER support will work. `parseUFLEX` uses `xml2js`, converts the XML string into a type-safe `UFLEXTicket` object, and automatically handles all necessary type conversions (numbers, booleans, arrays).

If the WASM artifacts are missing, `parseUFLEX` throws an actionable error instructing you to run the build step. The decoded structure is strongly typed via the `UFLEXTicket` interface so you can rely on `issuingDetail`, traveler metadata, and transport documents being available in a predictable shape.

## Optimize your files

Actually the barcode reader is very dump, so the ticket you want to read, should be optimised before using this package. A better reading logic will be added in future versions.

### Images

Actually the package only supports images with a "nice to read" barcode. So it's best to crop the image to the dimensions of the barcode and save it as a monochrome image (1 bit colour depth).

### Extract barcode images from PDF files

You have to extract the barcode image from your PDF. The fastest (but not the best) way is to make a screen shot and save it as described before.
If you're using Linux or Mac OS X a much better way is to use `poppler-utils` and `imagemagick`:

```bash
# Extract images from pdf to .ppm or .pbm images. The last argument is a prefix for the extracted image file names.
pdfimages your-ticket.pdf your-ticket
# convert .ppm/.pbm to a readable format (png)
convert your-ticket-00x.ppm your-ticket-00x.png;
```

## Web Interface / Web Application

This branch introduces a web-based user interface for parsing ticket barcodes and verifying their signatures, built with Next.js.

### Running with Docker Compose (Recommended)

To build and run the web application containerized:

```bash
docker compose up -d --build
```

The application will be available at [http://localhost:8089](http://localhost:8089).

### Local Development

To run the web application locally without Docker:

```bash
# From the root directory:
pnpm install
pnpm --filter web dev
```

Then open [http://localhost:3000](http://localhost:3000) in your browser.

## Expected Quality

The _UIC 913.3_ specifications aren't available for free, so the whole underlying logic is build upon third party sources, particularly the Python script [onlineticket](https://github.com/rumpeltux/onlineticket/) from Hagen Fritzsch, the [diploma thesis](https://monami.hs-mittweida.de/files/4983/WaitzRoman_Diplomarbeit.pdf) from Roman Waitz and the Wikipedia discussion about [Online-Tickets](https://de.wikipedia.org/wiki/Diskussion:Online-Ticket). Therefore results from this package (especially the parsing logic) should be taken with care.
Please feel free to open an issue, if you guess there's a wrong interpretation of data fields or corresponding values.

## Contributing

Feel free to contribute.
