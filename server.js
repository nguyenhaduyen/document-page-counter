const express = require("express");
const multer = require("multer");
const AdmZip = require("adm-zip");
const { XMLParser } = require("fast-xml-parser");
const { PDFDocument } = require("pdf-lib");
const fs = require("fs");
const path = require("path");

const app = express();

// Hiển thị index.html
app.use(express.static(__dirname));

// Upload tạm
const upload = multer({
    dest: "temp/"
});

// Trang chủ
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

// API đếm số trang
app.post("/page-count", upload.single("file"), async (req, res) => {

    if (!req.file) {
        return res.status(400).json({
            success: false,
            message: "No file uploaded."
        });
    }

    const ext = path.extname(req.file.originalname).toLowerCase();

    if (ext !== ".docx" && ext !== ".pdf") {

        fs.unlinkSync(req.file.path);

        return res.status(400).json({
            success: false,
            message: "Only DOCX and PDF files are supported."
        });

    }

    try {

        let pages = 0;

        //---------------------------------------
        // DOCX
        //---------------------------------------
        if (ext === ".docx") {

            const zip = new AdmZip(req.file.path);

            const entry = zip.getEntry("docProps/app.xml");

            if (!entry) {

                throw new Error("Cannot find page information.");

            }

            const xml = entry.getData().toString("utf8");

            const parser = new XMLParser();

            const json = parser.parse(xml);

            pages = Number(json.Properties?.Pages || 0);

        }

        //---------------------------------------
        // PDF
        //---------------------------------------
        else {

            const bytes = fs.readFileSync(req.file.path);

            const pdf = await PDFDocument.load(bytes);

            pages = pdf.getPageCount();

        }

        fs.unlinkSync(req.file.path);

        return res.json({

            success: true,
            fileType: ext.replace(".", "").toUpperCase(),
            pages: pages

        });

    }
    catch (err) {

        if (fs.existsSync(req.file.path)) {

            fs.unlinkSync(req.file.path);

        }

        return res.status(500).json({

            success: false,
            message: err.message

        });

    }

});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {

    console.log("======================================");
    console.log("Server is running!");
    console.log(`http://localhost:${PORT}`);
    console.log("======================================");

});