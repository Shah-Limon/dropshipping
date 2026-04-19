const express = require("express");
const cors = require("cors");
const { MongoClient, ServerApiVersion, ObjectId } = require("mongodb");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const { GoogleGenerativeAI } = require("@google/generative-ai");
const dotenv = require("dotenv");
const nodemailer = require("nodemailer");
require("dotenv").config();
const port = process.env.PORT || 5000;
const app = express();
const fs = require("fs");
const path = require("path");
const cron = require("node-cron");
const { v4: uuidv4 } = require("uuid");

// Global error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).send({
    success: false,
    message: "Internal Server Error",
    error: err.stack,
  });
});

app.use(cors());
app.use(express.json());

// Create a transporter variable to store the nodemailer transporter
let transporter;

// Function to initialize or reinitialize SMTP transporter
function initializeTransporter() {
  transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  // Verify the transporter works
  transporter.verify((error) => {
    if (error) {
      console.error("SMTP Transporter verification failed:", error);
    } else {
      console.log("SMTP Transporter is ready to send emails");
    }
  });

  return transporter;
}

// Initialize SMTP transporter on server start
initializeTransporter();

// MongoDB connection URI
// const uri =
//   "mongodb+srv://AtTheRateWebsite:d3g1zYZzDExvrum5@cluster0attheratewebsit.winf0kh.mongodb.net/?appName=Cluster0AtTheRateWebsite";

const uri = process.env.MONGODB_URL;

const client = new MongoClient(uri, {
  useNewUrlParser: true,
  useUnifiedTopology: true,
  serverApi: ServerApiVersion.v1,
});

async function run() {
  try {
    await client.connect();
    /* new collection start */

    const bannerSectionCollection = client
      .db("marketPlaceDB")
      .collection("bannerSection");
    const navbarCollection = client.db("marketPlaceDB").collection("navbar");
    const aboutSectionCollection = client
      .db("marketPlaceDB")
      .collection("allAboutSection");
    const featuresSectionCollection = client
      .db("marketPlaceDB")
      .collection("featuresSection");
    const testimonialSectionCollection = client
      .db("marketPlaceDB")
      .collection("TestimonialsSection");
    const footerCollection = client
      .db("marketPlaceDB")
      .collection("footerSection");
    const geminiKeysCollection = client
      .db("marketPlaceDB")
      .collection("geminiKeys");
    /* new collection end */
    const usersCollection = client.db("marketPlaceDB").collection("users");

    const packageCollections = client
      .db("marketPlaceDB")
      .collection("packages");
    const orderCollections = client.db("marketPlaceDB").collection("orders");
    const supportMessageCollections = client
      .db("marketPlaceDB")
      .collection("supportMessage");

    const contactSectionCollection = client
      .db("marketPlaceDB")
      .collection("contactSection");
    const paypalCollection = client.db("marketPlaceDB").collection("paypal");
    const itemsOrderCollection = client
      .db("marketPlaceDB")
      .collection("itemsOrder");

    /* itemsOrderCollection */
    app.post("/new-item-order", async (req, res) => {
      const order = {
        ...req.body,
        createdAt: new Date(),
      };

      try {
        const result = await itemsOrderCollection.insertOne(order);

        // Send response first — don't block user
        res.send(result);

        // Background email sending
        sendOrderEmail(order).catch((error) => {
          console.error("Email sending failed:", error);
        });
      } catch (error) {
        console.error("Order creation failed:", error);
        res.status(500).json({ message: "Order creation failed." });
      }
    });

    // Email sending function
    async function sendOrderEmail(order) {
      const transporter = nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      const mailOptions = {
        from: process.env.MY_EMAIL,
        to: order.customerEmail,
        subject: `🎉 Order Confirmed - ${order.packageName}`,
        html: `
    <!DOCTYPE html>
    <html>
    <head>
      <style>
        body {
          font-family: 'Segoe UI', sans-serif;
          background-color: #f4f4f4;
          margin: 0;
          padding: 0;
        }
        .container {
          background-color: #ffffff;
          margin: 40px auto;
          padding: 30px;
          max-width: 600px;
          border-radius: 8px;
          box-shadow: 0 0 10px rgba(0,0,0,0.05);
        }
        .header {
          text-align: center;
          padding-bottom: 20px;
          border-bottom: 1px solid #ddd;
        }
        .header h2 {
          color: #333;
        }
        .content {
          padding: 20px 0;
          color: #555;
        }
        .content p {
          margin: 10px 0;
        }
        .details {
          background-color: #f9f9f9;
          padding: 15px;
          border-radius: 5px;
          margin: 20px 0;
        }
        .details strong {
          display: inline-block;
          width: 140px;
        }
        .button {
          display: inline-block;
          padding: 12px 20px;
          margin-top: 20px;
          background-color: #007BFF;
          color: #fff;
          text-decoration: none;
          border-radius: 5px;
        }
        .footer {
          text-align: center;
          margin-top: 30px;
          font-size: 12px;
          color: #999;
        }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h2>Order Confirmation</h2>
          <p>Thank you for your order, ${order.customerName}!</p>
        </div>
        <div class="content">
          <p>Your order has been successfully placed. Here are your order details:</p>
          <div class="details">
            <p><strong>Order ID:</strong> ${order.orderId}</p>
            <p><strong>Item Name:</strong> ${order.packageName}</p>
            <p><strong>Price:</strong> $${order.packagePrice}</p>
            <p><strong>Processing Fee:</strong> $${order.processingFee}</p>
            <p><strong>Total Price:</strong> $${order.totalPrice}</p>
            <p><strong>Order Date:</strong> ${order.orderDate}</p>
          <p><strong>Status:</strong> ${
            order.paymentStatus.charAt(0).toUpperCase() +
            order.paymentStatus.slice(1).toLowerCase()
          }</p>

          </div>
          <p>We will process your order shortly. You can track your order status in your account.</p>
        </div>
        <div class="footer">
          <p>If you have any questions, feel free to reply to this email.</p>
          <p>© ${new Date().getFullYear()}. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `,
      };
      await transporter.sendMail(mailOptions);
    }

    // GET all Gemini API keys
    app.get("/api/gemini-keys", async (req, res) => {
      try {
        const keys = await geminiKeysCollection
          .find({})
          .sort({ createdAt: -1 })
          .toArray();

        res.status(200).send({
          success: true,
          data: keys,
          message: "Gemini API keys fetched successfully",
        });
      } catch (error) {
        console.error("Error fetching Gemini API keys:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch Gemini API keys",
          error: error.message,
        });
      }
    });

    // POST - Add a new Gemini API key
    app.post("/api/gemini-keys", async (req, res) => {
      try {
        const { name, key, isActive } = req.body;

        // Validate required fields
        if (!name || !key) {
          return res.status(400).send({
            success: false,
            message: "Name and key are required fields",
          });
        }

        const newKey = {
          name: name.trim(),
          key: key.trim(),
          isActive: typeof isActive === "boolean" ? isActive : true,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        const result = await geminiKeysCollection.insertOne(newKey);

        res.status(201).send({
          success: true,
          data: { ...newKey, _id: result.insertedId },
          message: "Gemini API key added successfully",
        });
      } catch (error) {
        console.error("Error adding Gemini API key:", error);
        res.status(500).send({
          success: false,
          message: "Failed to add Gemini API key",
          error: error.message,
        });
      }
    });

    // PUT - Update a Gemini API key
    app.put("/api/gemini-keys/:id", async (req, res) => {
      try {
        const { id } = req.params;
        const { name, key, isActive } = req.body;

        // Validate required fields
        if (!name || !key) {
          return res.status(400).send({
            success: false,
            message: "Name and key are required fields",
          });
        }

        if (!ObjectId.isValid(id)) {
          return res.status(400).send({
            success: false,
            message: "Invalid key ID",
          });
        }

        const updateData = {
          name: name.trim(),
          key: key.trim(),
          isActive: typeof isActive === "boolean" ? isActive : true,
          updatedAt: new Date(),
        };

        const result = await geminiKeysCollection.updateOne(
          { _id: new ObjectId(id) },
          { $set: updateData }
        );

        if (result.matchedCount === 0) {
          return res.status(404).send({
            success: false,
            message: "Gemini API key not found",
          });
        }

        // Get the updated key
        const updatedKey = await geminiKeysCollection.findOne({
          _id: new ObjectId(id),
        });

        res.status(200).send({
          success: true,
          data: updatedKey,
          message: "Gemini API key updated successfully",
        });
      } catch (error) {
        console.error("Error updating Gemini API key:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update Gemini API key",
          error: error.message,
        });
      }
    });

    // DELETE - Remove a Gemini API key
    app.delete("/api/gemini-keys/:id", async (req, res) => {
      try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
          return res.status(400).send({
            success: false,
            message: "Invalid key ID",
          });
        }

        const result = await geminiKeysCollection.deleteOne({
          _id: new ObjectId(id),
        });

        if (result.deletedCount === 0) {
          return res.status(404).send({
            success: false,
            message: "Gemini API key not found",
          });
        }

        res.status(200).send({
          success: true,
          message: "Gemini API key deleted successfully",
        });
      } catch (error) {
        console.error("Error deleting Gemini API key:", error);
        res.status(500).send({
          success: false,
          message: "Failed to delete Gemini API key",
          error: error.message,
        });
      }
    });

    // PATCH - Toggle active status of a Gemini API key
    app.patch("/api/gemini-keys/:id/toggle", async (req, res) => {
      try {
        const { id } = req.params;

        if (!ObjectId.isValid(id)) {
          return res.status(400).send({
            success: false,
            message: "Invalid key ID",
          });
        }

        // Find the current key to get its current status
        const currentKey = await geminiKeysCollection.findOne({
          _id: new ObjectId(id),
        });

        if (!currentKey) {
          return res.status(404).send({
            success: false,
            message: "Gemini API key not found",
          });
        }

        const newActiveStatus = !currentKey.isActive;

        const result = await geminiKeysCollection.updateOne(
          { _id: new ObjectId(id) },
          {
            $set: {
              isActive: newActiveStatus,
              updatedAt: new Date(),
            },
          }
        );

        // Get the updated key
        const updatedKey = await geminiKeysCollection.findOne({
          _id: new ObjectId(id),
        });

        res.status(200).send({
          success: true,
          data: updatedKey,
          message: `Gemini API key ${
            newActiveStatus ? "activated" : "deactivated"
          } successfully`,
        });
      } catch (error) {
        console.error("Error toggling Gemini API key status:", error);
        res.status(500).send({
          success: false,
          message: "Failed to toggle Gemini API key status",
          error: error.message,
        });
      }
    });

    // Add this collection
    const navLogoCollection = client.db("marketPlaceDB").collection("navLogo");

    // Default logo data
    const defaultLogoData = {
      imageUrl: "https://aiforge.baseecom.com/assets/img/logo/white-logo-2.svg",
      altText: "Company Logo",
      linkUrl: "/",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // GET logo data
    app.get("/api/nav-logo", async (req, res) => {
      try {
        let logo = await navLogoCollection.findOne({});
        if (!logo) {
          await navLogoCollection.insertOne(defaultLogoData);
          logo = defaultLogoData;
        }
        res.status(200).send({
          success: true,
          data: logo,
          message: "Logo data fetched successfully",
        });
      } catch (error) {
        console.error("Error fetching logo:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch logo data",
          error: error.message,
        });
      }
    });

    // UPDATE logo data
    app.put("/api/nav-logo", async (req, res) => {
      try {
        const { imageUrl, altText, linkUrl, isActive } = req.body;

        // Validate required fields
        if (!imageUrl) {
          return res.status(400).send({
            success: false,
            message: "Image URL is required",
          });
        }

        const logoData = {
          imageUrl: imageUrl.trim(),
          altText: altText || "Company Logo",
          linkUrl: linkUrl || "/",
          isActive: typeof isActive === "boolean" ? isActive : true,
          updatedAt: new Date(),
        };

        const existingLogo = await navLogoCollection.findOne({});
        if (existingLogo) {
          await navLogoCollection.updateOne({}, { $set: logoData });
        } else {
          logoData.createdAt = new Date();
          await navLogoCollection.insertOne(logoData);
        }

        const updatedLogo = await navLogoCollection.findOne({});
        res.status(200).send({
          success: true,
          message: "Logo updated successfully",
          data: updatedLogo,
        });
      } catch (error) {
        console.error("Error updating logo:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update logo data",
          error: error.message,
        });
      }
    });

    // PATCH - Toggle logo active status
    app.patch("/api/nav-logo/toggle", async (req, res) => {
      try {
        const existingLogo = await navLogoCollection.findOne({});
        if (!existingLogo) {
          return res.status(404).send({
            success: false,
            message: "Logo not found",
          });
        }

        const newActiveStatus = !existingLogo.isActive;
        await navLogoCollection.updateOne(
          {},
          {
            $set: {
              isActive: newActiveStatus,
              updatedAt: new Date(),
            },
          }
        );

        const updatedLogo = await navLogoCollection.findOne({});
        res.status(200).send({
          success: true,
          message: `Logo ${
            newActiveStatus ? "activated" : "deactivated"
          } successfully`,
          data: updatedLogo,
        });
      } catch (error) {
        console.error("Error toggling logo:", error);
        res.status(500).send({
          success: false,
          message: "Failed to toggle logo status",
          error: error.message,
        });
      }
    });

    // POST - Reset logo to default
    app.post("/api/nav-logo/reset", async (req, res) => {
      try {
        await navLogoCollection.deleteMany({});
        const resetData = { ...defaultLogoData };
        resetData.createdAt = new Date();
        resetData.updatedAt = new Date();
        await navLogoCollection.insertOne(resetData);

        const newLogo = await navLogoCollection.findOne({});
        res.status(200).send({
          success: true,
          message: "Logo reset to default successfully",
          data: newLogo,
        });
      } catch (error) {
        console.error("Error resetting logo:", error);
        res.status(500).send({
          success: false,
          message: "Failed to reset logo",
          error: error.message,
        });
      }
    });

    /* ===============================
   BANNER SECTION API ENDPOINTS
============================= */
    // Default data for Banner Section
    const defaultBannerSectionData = {
      backgroundImage:
        "https://aiforge.baseecom.com/assets/img/hero/hero-4.jpg",
      title:
        "<span>Shop</span> trending products <span>with</span> fast worldwide delivery",
      description:
        "Discover high-quality, trending products sourced from trusted suppliers and delivered directly to your doorstep at unbeatable prices.",
      buttonText: "About Us",
      buttonLink: "/about",
      buttonIcon: "fa-sharp fa-regular fa-arrow-up-right",
      images: [
        {
          id: 1,
          src: "/assets/img/hero/02.jpg",
          alt: "img",
          style: "style-2",
          delay: ".3s",
        },
        {
          id: 2,
          src: "/assets/img/hero/03.jpg",
          alt: "img",
          style: "",
          delay: ".5s",
        },
        {
          id: 3,
          src: "/assets/img/hero/04.jpg",
          alt: "img",
          style: "style-3",
          delay: ".7s",
        },
      ],
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // GET banner section data (already exists in your code, but let's update it)
    app.get("/api/banner-section", async (req, res) => {
      try {
        let bannerSection = await bannerSectionCollection.findOne({});

        // If no data exists, create default data
        if (!bannerSection) {
          await bannerSectionCollection.insertOne(defaultBannerSectionData);
          bannerSection = defaultBannerSectionData;
        }

        res.status(200).send({
          success: true,
          data: bannerSection,
          message: "Banner section data fetched successfully",
        });
      } catch (error) {
        console.error("Error fetching banner section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch banner section data",
          error: error.message,
        });
      }
    });

    // CREATE/UPDATE banner section data (already exists in your code, but let's update it)
    app.put("/api/banner-section", async (req, res) => {
      try {
        const {
          backgroundImage,
          title,
          description,
          buttonText,
          buttonLink,
          buttonIcon,
          images,
          isActive,
        } = req.body;

        // Validate required fields
        if (!title) {
          return res.status(400).send({
            success: false,
            message: "Title is required",
          });
        }

        const bannerSectionData = {
          backgroundImage:
            backgroundImage || defaultBannerSectionData.backgroundImage,
          title: title.trim(),
          description: description || "",
          buttonText: buttonText || "explore now",
          buttonLink: buttonLink || "contact.html",
          buttonIcon: buttonIcon || "fa-sharp fa-regular fa-arrow-up-right",
          images: images || defaultBannerSectionData.images,
          isActive: typeof isActive === "boolean" ? isActive : true,
          updatedAt: new Date(),
        };

        // Check if a document already exists
        const existingSection = await bannerSectionCollection.findOne({});

        if (existingSection) {
          // Update existing document
          await bannerSectionCollection.updateOne(
            {},
            { $set: bannerSectionData }
          );
        } else {
          // Create new document if one doesn't exist
          bannerSectionData.createdAt = new Date();
          await bannerSectionCollection.insertOne(bannerSectionData);
        }

        // Fetch and return updated data
        const updatedSection = await bannerSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: "Banner section updated successfully",
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error updating banner section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update banner section data",
          error: error.message,
        });
      }
    });

    // PATCH - Toggle banner active status (already exists in your code)
    app.patch("/api/banner-section/toggle", async (req, res) => {
      try {
        const existingSection = await bannerSectionCollection.findOne({});

        if (!existingSection) {
          return res.status(404).send({
            success: false,
            message: "Banner section not found",
          });
        }

        const newActiveStatus = !existingSection.isActive;

        await bannerSectionCollection.updateOne(
          {},
          {
            $set: {
              isActive: newActiveStatus,
              updatedAt: new Date(),
            },
          }
        );

        const updatedSection = await bannerSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: `Banner section ${
            newActiveStatus ? "activated" : "deactivated"
          } successfully`,
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error toggling banner section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to toggle banner section status",
          error: error.message,
        });
      }
    });

    // DELETE banner section (soft delete by setting isActive to false) (already exists in your code)
    app.delete("/api/banner-section", async (req, res) => {
      try {
        const existingSection = await bannerSectionCollection.findOne({});

        if (!existingSection) {
          return res.status(404).send({
            success: false,
            message: "Banner section not found",
          });
        }

        await bannerSectionCollection.updateOne(
          {},
          {
            $set: {
              isActive: false,
              updatedAt: new Date(),
            },
          }
        );

        res.status(200).send({
          success: true,
          message: "Banner section deactivated successfully",
        });
      } catch (error) {
        console.error("Error deactivating banner section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to deactivate banner section",
          error: error.message,
        });
      }
    });

    // POST - Reset banner section to default (already exists in your code)
    app.post("/api/banner-section/reset", async (req, res) => {
      try {
        // Delete existing document
        await bannerSectionCollection.deleteMany({});

        // Insert fresh default data
        const resetData = { ...defaultBannerSectionData };
        resetData.createdAt = new Date();
        resetData.updatedAt = new Date();

        await bannerSectionCollection.insertOne(resetData);

        const newSection = await bannerSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: "Banner section reset to default successfully",
          data: newSection,
        });
      } catch (error) {
        console.error("Error resetting banner section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to reset banner section",
          error: error.message,
        });
      }
    });

    /* ===============================
     ABOUT SECTION API ENDPOINTS
     ================================ */

    // Default data for About Section
    // Default data for About Section
    const defaultAboutSectionData = {
      title:
        "Shop trending products with <b>confidence</b> <br />from our global dropshipping store <br />no <b>middlemen</b> involved",
      leftContent: {
        title: "Smart online shopping at your <span>fingertips</span>",
        description:
          "Our dropshipping store brings you high-quality, trending products sourced from trusted suppliers worldwide. We focus on affordability, convenience, and fast delivery to ensure a seamless shopping experience for every customer.",
        image: "assets/img/about/02.jpg",
      },
      rightContent: {
        description:
          "From discovering the latest must-have products to enjoying secure payments and reliable shipping, we handle everything behind the scenes so you can shop with confidence. Customer satisfaction, quality control, and value are at the heart of our store.",
        mainImage: "assets/img/about/03.jpg",
        image1: "assets/img/about/04.jpg",
        image2: "assets/img/about/05.jpg",
      },
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // GET about section data
    app.get("/api/about-section", async (req, res) => {
      try {
        let aboutSection = await aboutSectionCollection.findOne({});

        // If no data exists, create default data
        if (!aboutSection) {
          await aboutSectionCollection.insertOne(defaultAboutSectionData);
          aboutSection = defaultAboutSectionData;
        }

        res.status(200).send({
          success: true,
          data: aboutSection,
          message: "About section data fetched successfully",
        });
      } catch (error) {
        console.error("Error fetching about section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch about section data",
          error: error.message,
        });
      }
    });

    // CREATE/UPDATE about section data
    app.put("/api/about-section", async (req, res) => {
      try {
        const { title, leftContent, rightContent, isActive } = req.body;

        // Validate required fields
        if (!title) {
          return res.status(400).send({
            success: false,
            message: "Title is required",
          });
        }

        const aboutSectionData = {
          title: title.trim(),
          leftContent: leftContent || {},
          rightContent: rightContent || {},
          isActive: typeof isActive === "boolean" ? isActive : true,
          updatedAt: new Date(),
        };

        // Check if a document already exists
        const existingSection = await aboutSectionCollection.findOne({});

        if (existingSection) {
          // Update existing document
          await aboutSectionCollection.updateOne(
            {},
            { $set: aboutSectionData }
          );
        } else {
          // Create new document if one doesn't exist
          aboutSectionData.createdAt = new Date();
          await aboutSectionCollection.insertOne(aboutSectionData);
        }

        // Fetch and return updated data
        const updatedSection = await aboutSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: "About section updated successfully",
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error updating about section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update about section data",
          error: error.message,
        });
      }
    });

    // PATCH - Toggle about section active status
    app.patch("/api/about-section/toggle", async (req, res) => {
      try {
        const existingSection = await aboutSectionCollection.findOne({});

        if (!existingSection) {
          return res.status(404).send({
            success: false,
            message: "About section not found",
          });
        }

        const newActiveStatus = !existingSection.isActive;

        await aboutSectionCollection.updateOne(
          {},
          {
            $set: {
              isActive: newActiveStatus,
              updatedAt: new Date(),
            },
          }
        );

        const updatedSection = await aboutSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: `About section ${
            newActiveStatus ? "activated" : "deactivated"
          } successfully`,
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error toggling about section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to toggle about section status",
          error: error.message,
        });
      }
    });

    // DELETE about section (soft delete by setting isActive to false)
    app.delete("/api/about-section", async (req, res) => {
      try {
        const existingSection = await aboutSectionCollection.findOne({});

        if (!existingSection) {
          return res.status(404).send({
            success: false,
            message: "About section not found",
          });
        }

        await aboutSectionCollection.updateOne(
          {},
          {
            $set: {
              isActive: false,
              updatedAt: new Date(),
            },
          }
        );

        res.status(200).send({
          success: true,
          message: "About section deactivated successfully",
        });
      } catch (error) {
        console.error("Error deactivating about section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to deactivate about section",
          error: error.message,
        });
      }
    });

    // POST - Reset about section to default
    app.post("/api/about-section/reset", async (req, res) => {
      try {
        // Delete existing document
        await aboutSectionCollection.deleteMany({});

        // Insert fresh default data
        const resetData = { ...defaultAboutSectionData };
        resetData.createdAt = new Date();
        resetData.updatedAt = new Date();

        await aboutSectionCollection.insertOne(resetData);

        const newSection = await aboutSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: "About section reset to default successfully",
          data: newSection,
        });
      } catch (error) {
        console.error("Error resetting about section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to reset about section",
          error: error.message,
        });
      }
    });

    // Add this to your server.js file after the existing collections

    const marqueeSectionCollection = client
      .db("marketPlaceDB")
      .collection("marqueeSection");

    // Default data for Marquee Section
    // Default data for Marquee Section
    const defaultMarqueeSectionData = {
      items: [
        {
          id: 1,
          text: "trending products",
          image: "assets/img/has-2.png",
        },
        {
          id: 2,
          text: "fast worldwide shipping",
          image: "assets/img/has-2.png",
        },
        {
          id: 3,
          text: "secure online payments",
          image: "assets/img/has-2.png",
        },
      ],
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // GET marquee section data
    app.get("/api/marquee-section", async (req, res) => {
      try {
        let marqueeSection = await marqueeSectionCollection.findOne({});

        // If no data exists, create default data
        if (!marqueeSection) {
          await marqueeSectionCollection.insertOne(defaultMarqueeSectionData);
          marqueeSection = defaultMarqueeSectionData;
        }

        res.status(200).send({
          success: true,
          data: marqueeSection,
          message: "Marquee section data fetched successfully",
        });
      } catch (error) {
        console.error("Error fetching marquee section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch marquee section data",
          error: error.message,
        });
      }
    });

    // CREATE/UPDATE marquee section data
    app.put("/api/marquee-section", async (req, res) => {
      try {
        const { items, isActive } = req.body;

        // Validate required fields
        if (!items || !Array.isArray(items) || items.length === 0) {
          return res.status(400).send({
            success: false,
            message: "Items array is required and cannot be empty",
          });
        }

        const marqueeSectionData = {
          items: items,
          isActive: typeof isActive === "boolean" ? isActive : true,
          updatedAt: new Date(),
        };

        // Check if a document already exists
        const existingSection = await marqueeSectionCollection.findOne({});

        if (existingSection) {
          // Update existing document
          await marqueeSectionCollection.updateOne(
            {},
            { $set: marqueeSectionData }
          );
        } else {
          // Create new document if one doesn't exist
          marqueeSectionData.createdAt = new Date();
          await marqueeSectionCollection.insertOne(marqueeSectionData);
        }

        // Fetch and return updated data
        const updatedSection = await marqueeSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: "Marquee section updated successfully",
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error updating marquee section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update marquee section data",
          error: error.message,
        });
      }
    });

    // PATCH - Toggle marquee active status
    app.patch("/api/marquee-section/toggle", async (req, res) => {
      try {
        const existingSection = await marqueeSectionCollection.findOne({});

        if (!existingSection) {
          return res.status(404).send({
            success: false,
            message: "Marquee section not found",
          });
        }

        const newActiveStatus = !existingSection.isActive;

        await marqueeSectionCollection.updateOne(
          {},
          {
            $set: {
              isActive: newActiveStatus,
              updatedAt: new Date(),
            },
          }
        );

        const updatedSection = await marqueeSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: `Marquee section ${
            newActiveStatus ? "activated" : "deactivated"
          } successfully`,
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error toggling marquee section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to toggle marquee section status",
          error: error.message,
        });
      }
    });

    // DELETE marquee section (soft delete by setting isActive to false)
    app.delete("/api/marquee-section", async (req, res) => {
      try {
        const existingSection = await marqueeSectionCollection.findOne({});

        if (!existingSection) {
          return res.status(404).send({
            success: false,
            message: "Marquee section not found",
          });
        }

        await marqueeSectionCollection.updateOne(
          {},
          {
            $set: {
              isActive: false,
              updatedAt: new Date(),
            },
          }
        );

        res.status(200).send({
          success: true,
          message: "Marquee section deactivated successfully",
        });
      } catch (error) {
        console.error("Error deactivating marquee section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to deactivate marquee section",
          error: error.message,
        });
      }
    });

    // POST - Reset marquee section to default
    app.post("/api/marquee-section/reset", async (req, res) => {
      try {
        // Delete existing document
        await marqueeSectionCollection.deleteMany({});

        // Insert fresh default data
        const resetData = { ...defaultMarqueeSectionData };
        resetData.createdAt = new Date();
        resetData.updatedAt = new Date();

        await marqueeSectionCollection.insertOne(resetData);

        const newSection = await marqueeSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: "Marquee section reset to default successfully",
          data: newSection,
        });
      } catch (error) {
        console.error("Error resetting marquee section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to reset marquee section",
          error: error.message,
        });
      }
    });

    // Add this to your server.js file after the existing collections

    const projectSectionCollection = client
      .db("marketPlaceDB")
      .collection("projectSection");

    // Default data for Project Section
    const defaultProjectSectionData = {
      vectorShape: "assets/img/Vector-3.png",
      projects: [
        {
          id: 1,
          type: "image-left",
          image: "assets/img/project/04.jpg",
          title:
            "Trending&nbsp;Dropshipping&nbsp;<span> Smart Online Shopping </span> Experience",
          description:
            "Our dropshipping store connects you with trending, high-quality products sourced from trusted global suppliers. We focus on product quality, competitive pricing, and reliable delivery to help customers shop confidently and conveniently.",
          buttonText: "About Us",
          buttonLink: "/about",
          buttonIcon: "fa-sharp fa-regular fa-arrow-up-right",
          animationDelay: {
            title: ".3s",
            description: ".5s",
          },
        },
        {
          id: 2,
          type: "image-right",
          image: "assets/img/project/05.jpg",
          title:
            "Fast&nbsp;Worldwide&nbsp;Shipping &amp;<span> Customer-Focused </span> Service",
          description:
            "From order processing to doorstep delivery, we ensure a smooth and secure shopping experience. With fast worldwide shipping, secure payments, and responsive customer support, we make online shopping simple and stress-free.",
          buttonText: "About Us",
          buttonLink: "/about",
          buttonIcon: "fa-sharp fa-regular fa-arrow-up-right",
          animationDelay: {
            title: ".3s",
            description: ".5s",
            button: ".7s",
          },
        },
      ],
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // GET project section data
    app.get("/api/project-section", async (req, res) => {
      try {
        let projectSection = await projectSectionCollection.findOne({});

        // If no data exists, create default data
        if (!projectSection) {
          await projectSectionCollection.insertOne(defaultProjectSectionData);
          projectSection = defaultProjectSectionData;
        }

        res.status(200).send({
          success: true,
          data: projectSection,
          message: "Project section data fetched successfully",
        });
      } catch (error) {
        console.error("Error fetching project section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch project section data",
          error: error.message,
        });
      }
    });

    // CREATE/UPDATE project section data
    app.put("/api/project-section", async (req, res) => {
      try {
        const { vectorShape, projects, isActive } = req.body;

        // Validate required fields
        if (!projects || !Array.isArray(projects) || projects.length === 0) {
          return res.status(400).send({
            success: false,
            message: "Projects array is required and cannot be empty",
          });
        }

        const projectSectionData = {
          vectorShape: vectorShape || defaultProjectSectionData.vectorShape,
          projects: projects,
          isActive: typeof isActive === "boolean" ? isActive : true,
          updatedAt: new Date(),
        };

        // Check if a document already exists
        const existingSection = await projectSectionCollection.findOne({});

        if (existingSection) {
          // Update existing document
          await projectSectionCollection.updateOne(
            {},
            { $set: projectSectionData }
          );
        } else {
          // Create new document if one doesn't exist
          projectSectionData.createdAt = new Date();
          await projectSectionCollection.insertOne(projectSectionData);
        }

        // Fetch and return updated data
        const updatedSection = await projectSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: "Project section updated successfully",
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error updating project section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update project section data",
          error: error.message,
        });
      }
    });

    // PATCH - Toggle project active status
    app.patch("/api/project-section/toggle", async (req, res) => {
      try {
        const existingSection = await projectSectionCollection.findOne({});

        if (!existingSection) {
          return res.status(404).send({
            success: false,
            message: "Project section not found",
          });
        }

        const newActiveStatus = !existingSection.isActive;

        await projectSectionCollection.updateOne(
          {},
          {
            $set: {
              isActive: newActiveStatus,
              updatedAt: new Date(),
            },
          }
        );

        const updatedSection = await projectSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: `Project section ${
            newActiveStatus ? "activated" : "deactivated"
          } successfully`,
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error toggling project section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to toggle project section status",
          error: error.message,
        });
      }
    });

    // DELETE project section (soft delete by setting isActive to false)
    app.delete("/api/project-section", async (req, res) => {
      try {
        const existingSection = await projectSectionCollection.findOne({});

        if (!existingSection) {
          return res.status(404).send({
            success: false,
            message: "Project section not found",
          });
        }

        await projectSectionCollection.updateOne(
          {},
          {
            $set: {
              isActive: false,
              updatedAt: new Date(),
            },
          }
        );

        res.status(200).send({
          success: true,
          message: "Project section deactivated successfully",
        });
      } catch (error) {
        console.error("Error deactivating project section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to deactivate project section",
          error: error.message,
        });
      }
    });

    // POST - Reset project section to default
    app.post("/api/project-section/reset", async (req, res) => {
      try {
        // Delete existing document
        await projectSectionCollection.deleteMany({});

        // Insert fresh default data
        const resetData = { ...defaultProjectSectionData };
        resetData.createdAt = new Date();
        resetData.updatedAt = new Date();

        await projectSectionCollection.insertOne(resetData);

        const newSection = await projectSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: "Project section reset to default successfully",
          data: newSection,
        });
      } catch (error) {
        console.error("Error resetting project section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to reset project section",
          error: error.message,
        });
      }
    });

    /* ===============================
   FEATURES SECTION API ENDPOINTS
   =============================== */

    // Default data for Features Section
    const defaultFeaturesSectionData = {
      backgroundImage: "assets/img/work-process-bg.jpg",
      titleIcon: "assets/img/title-icon.png",
      title: "Our <b>Shopping Process</b>",
      subtitle: "How we source, process, and deliver products to your doorstep",
      features: [
        {
          id: 1,
          icon: "assets/img/icon/19.svg",
          number: "01",
          title: "Discover Products",
          description:
            "We carefully research and select trending, high-quality products from trusted global suppliers to meet customer needs.",
          animationDelay: ".2s",
        },
        {
          id: 2,
          icon: "assets/img/icon/20.svg",
          number: "02",
          title: "Place Order",
          description:
            "Choose your favorite products, place your order securely, and enjoy a smooth and simple checkout experience.",
          animationDelay: ".4s",
        },
        {
          id: 3,
          icon: "assets/img/icon/21.svg",
          number: "03",
          title: "Order Processing",
          description:
            "Once your order is placed, we process it quickly and coordinate with our suppliers to prepare it for shipment.",
          animationDelay: ".6s",
        },
        {
          id: 4,
          icon: "assets/img/icon/22.svg",
          number: "04",
          title: "Fast Delivery",
          description:
            "Your order is shipped with reliable logistics partners, ensuring timely and secure delivery right to your door.",
          animationDelay: ".8s",
        },
      ],
      ctaSection: {
        backgroundImage: "assets/img/cta-bg.jpg",
        title: "Shop smarter with <br /><span /> trusted global suppliers",
        buttonText: "About Us",
        buttonLink: "/about",
        buttonIcon: "fa-sharp fa-regular fa-arrow-up-right",
        titleAnimationDelay: ".3s",
        buttonAnimationDelay: ".5s",
      },
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // GET features section data
    app.get("/api/features-section", async (req, res) => {
      try {
        let featuresSection = await featuresSectionCollection.findOne({});

        // If no data exists, create default data
        if (!featuresSection) {
          await featuresSectionCollection.insertOne(defaultFeaturesSectionData);
          featuresSection = defaultFeaturesSectionData;
        }

        res.status(200).send({
          success: true,
          data: featuresSection,
          message: "Features section data fetched successfully",
        });
      } catch (error) {
        console.error("Error fetching features section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch features section data",
          error: error.message,
        });
      }
    });

    // CREATE/UPDATE features section data
    app.put("/api/features-section", async (req, res) => {
      try {
        const {
          backgroundImage,
          titleIcon,
          title,
          subtitle,
          features,
          ctaSection,
          isActive,
        } = req.body;

        // Validate required fields
        if (!features || !Array.isArray(features) || features.length === 0) {
          return res.status(400).send({
            success: false,
            message: "Features array is required and cannot be empty",
          });
        }

        const featuresSectionData = {
          backgroundImage:
            backgroundImage || defaultFeaturesSectionData.backgroundImage,
          titleIcon: titleIcon || defaultFeaturesSectionData.titleIcon,
          title: title || defaultFeaturesSectionData.title,
          subtitle: subtitle || defaultFeaturesSectionData.subtitle,
          features: features,
          ctaSection: ctaSection || defaultFeaturesSectionData.ctaSection,
          isActive: typeof isActive === "boolean" ? isActive : true,
          updatedAt: new Date(),
        };

        // Check if a document already exists
        const existingSection = await featuresSectionCollection.findOne({});

        if (existingSection) {
          // Update existing document
          await featuresSectionCollection.updateOne(
            {},
            { $set: featuresSectionData }
          );
        } else {
          // Create new document if one doesn't exist
          featuresSectionData.createdAt = new Date();
          await featuresSectionCollection.insertOne(featuresSectionData);
        }

        // Fetch and return updated data
        const updatedSection = await featuresSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: "Features section updated successfully",
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error updating features section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update features section data",
          error: error.message,
        });
      }
    });

    // PATCH - Toggle features active status
    app.patch("/api/features-section/toggle", async (req, res) => {
      try {
        const existingSection = await featuresSectionCollection.findOne({});

        if (!existingSection) {
          return res.status(404).send({
            success: false,
            message: "Features section not found",
          });
        }

        const newActiveStatus = !existingSection.isActive;

        await featuresSectionCollection.updateOne(
          {},
          {
            $set: {
              isActive: newActiveStatus,
              updatedAt: new Date(),
            },
          }
        );

        const updatedSection = await featuresSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: `Features section ${
            newActiveStatus ? "activated" : "deactivated"
          } successfully`,
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error toggling features section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to toggle features section status",
          error: error.message,
        });
      }
    });

    // DELETE features section (soft delete by setting isActive to false)
    app.delete("/api/features-section", async (req, res) => {
      try {
        const existingSection = await featuresSectionCollection.findOne({});

        if (!existingSection) {
          return res.status(404).send({
            success: false,
            message: "Features section not found",
          });
        }

        await featuresSectionCollection.updateOne(
          {},
          {
            $set: {
              isActive: false,
              updatedAt: new Date(),
            },
          }
        );

        res.status(200).send({
          success: true,
          message: "Features section deactivated successfully",
        });
      } catch (error) {
        console.error("Error deactivating features section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to deactivate features section",
          error: error.message,
        });
      }
    });

    // POST - Reset features section to default
    app.post("/api/features-section/reset", async (req, res) => {
      try {
        // Delete existing document
        await featuresSectionCollection.deleteMany({});

        // Insert fresh default data
        const resetData = { ...defaultFeaturesSectionData };
        resetData.createdAt = new Date();
        resetData.updatedAt = new Date();

        await featuresSectionCollection.insertOne(resetData);

        const newSection = await featuresSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: "Features section reset to default successfully",
          data: newSection,
        });
      } catch (error) {
        console.error("Error resetting features section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to reset features section",
          error: error.message,
        });
      }
    });

    /* ===============================
   TESTIMONIAL SECTION API ENDPOINTS
=============================== */

    // Default data for Testimonial Section
    const defaultTestimonialSectionData = {
      titleIcon: "assets/img/title-icon.png",
      title: "Customer <b>reviews</b>",
      subtitle: "Real feedback from shoppers who love our products",
      shapes: {
        circle: "assets/img/testimonial/circle.png",
        radiusCircle: "assets/img/testimonial/radius-circle.png",
        circle2: "assets/img/testimonial/circle-2.png",
        circle3: "assets/img/testimonial/circle-3.png",
        vector: "assets/img/testimonial/vector.png",
      },
      clientImages: [
        {
          id: 1,
          src: "assets/img/testimonial/client-7.png",
          rating: false,
        },
        {
          id: 2,
          src: "assets/img/testimonial/client-8.png",
          rating: true,
        },
        {
          id: 3,
          src: "assets/img/testimonial/client-9.png",
          rating: false,
        },
      ],
      testimonials: [
        {
          id: 1,
          text: "The product quality exceeded my expectations and delivery was faster than I thought. I’m very happy with my purchase.",
          name: "Sarah M. Johnson",
          role: "Verified Buyer",
        },
        {
          id: 2,
          text: "Easy ordering process, secure checkout, and great customer support. I will definitely shop here again.",
          name: "Daniel R. Lee",
          role: "Repeat Customer",
        },
        {
          id: 3,
          text: "Exactly as described and well packaged. Great value for money and smooth overall experience.",
          name: "Emily K. Brown",
          role: "Satisfied Customer",
        },
      ],
      navigation: {
        prevIcon: "fa-regular fa-arrow-left",
        nextIcon: "fa-regular fa-arrow-right",
      },
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // GET testimonial section data
    app.get("/api/testimonial-section", async (req, res) => {
      try {
        let testimonialSection = await testimonialSectionCollection.findOne({});

        // If no data exists, create default data
        if (!testimonialSection) {
          await testimonialSectionCollection.insertOne(
            defaultTestimonialSectionData
          );
          testimonialSection = defaultTestimonialSectionData;
        }

        res.status(200).send({
          success: true,
          data: testimonialSection,
          message: "Testimonial section data fetched successfully",
        });
      } catch (error) {
        console.error("Error fetching testimonial section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch testimonial section data",
          error: error.message,
        });
      }
    });

    // CREATE/UPDATE testimonial section data
    app.put("/api/testimonial-section", async (req, res) => {
      try {
        const {
          titleIcon,
          title,
          subtitle,
          shapes,
          clientImages,
          testimonials,
          navigation,
          isActive,
        } = req.body;

        // Validate required fields
        if (
          !testimonials ||
          !Array.isArray(testimonials) ||
          testimonials.length === 0
        ) {
          return res.status(400).send({
            success: false,
            message: "Testimonials array is required and cannot be empty",
          });
        }

        const testimonialSectionData = {
          titleIcon: titleIcon || defaultTestimonialSectionData.titleIcon,
          title: title || defaultTestimonialSectionData.title,
          subtitle: subtitle || defaultTestimonialSectionData.subtitle,
          shapes: shapes || defaultTestimonialSectionData.shapes,
          clientImages:
            clientImages || defaultTestimonialSectionData.clientImages,
          testimonials: testimonials,
          navigation: navigation || defaultTestimonialSectionData.navigation,
          isActive: typeof isActive === "boolean" ? isActive : true,
          updatedAt: new Date(),
        };

        // Check if a document already exists
        const existingSection = await testimonialSectionCollection.findOne({});

        if (existingSection) {
          // Update existing document
          await testimonialSectionCollection.updateOne(
            {},
            { $set: testimonialSectionData }
          );
        } else {
          // Create new document if one doesn't exist
          testimonialSectionData.createdAt = new Date();
          await testimonialSectionCollection.insertOne(testimonialSectionData);
        }

        // Fetch and return updated data
        const updatedSection = await testimonialSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: "Testimonial section updated successfully",
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error updating testimonial section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update testimonial section data",
          error: error.message,
        });
      }
    });

    // PATCH - Toggle testimonial active status
    app.patch("/api/testimonial-section/toggle", async (req, res) => {
      try {
        const existingSection = await testimonialSectionCollection.findOne({});

        if (!existingSection) {
          return res.status(404).send({
            success: false,
            message: "Testimonial section not found",
          });
        }

        const newActiveStatus = !existingSection.isActive;

        await testimonialSectionCollection.updateOne(
          {},
          {
            $set: {
              isActive: newActiveStatus,
              updatedAt: new Date(),
            },
          }
        );

        const updatedSection = await testimonialSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: `Testimonial section ${
            newActiveStatus ? "activated" : "deactivated"
          } successfully`,
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error toggling testimonial section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to toggle testimonial section status",
          error: error.message,
        });
      }
    });

    // DELETE testimonial section (soft delete by setting isActive to false)
    app.delete("/api/testimonial-section", async (req, res) => {
      try {
        const existingSection = await testimonialSectionCollection.findOne({});

        if (!existingSection) {
          return res.status(404).send({
            success: false,
            message: "Testimonial section not found",
          });
        }

        await testimonialSectionCollection.updateOne(
          {},
          {
            $set: {
              isActive: false,
              updatedAt: new Date(),
            },
          }
        );

        res.status(200).send({
          success: true,
          message: "Testimonial section deactivated successfully",
        });
      } catch (error) {
        console.error("Error deactivating testimonial section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to deactivate testimonial section",
          error: error.message,
        });
      }
    });

    // POST - Reset testimonial section to default
    app.post("/api/testimonial-section/reset", async (req, res) => {
      try {
        // Delete existing document
        await testimonialSectionCollection.deleteMany({});

        // Insert fresh default data
        const resetData = { ...defaultTestimonialSectionData };
        resetData.createdAt = new Date();
        resetData.updatedAt = new Date();

        await testimonialSectionCollection.insertOne(resetData);

        const newSection = await testimonialSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          message: "Testimonial section reset to default successfully",
          data: newSection,
        });
      } catch (error) {
        console.error("Error resetting testimonial section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to reset testimonial section",
          error: error.message,
        });
      }
    });

    /* ===============================
   CONTACT SECTION API ENDPOINTS
=============================== */

    // Default contact section data
    const defaultContactData = {
      title: "Contact our experts",
      subtitle: "contact with us",
      backgroundImage: "/assets/img/contact-bg.jpg",
      starImage: "/assets/img/star.png",
      contactImage:
        "https://res.cloudinary.com/dpejluasa/image/upload/v1756821303/zcwxdohenx0r9yqimlxd.png",
      formTitle: "Get in touch",
      buttonText: "Send message",
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // GET contact section data
    app.get("/api/contact-section", async (req, res) => {
      try {
        let contactSection = await contactSectionCollection.findOne({});

        // If no data exists, create default data
        if (!contactSection) {
          await contactSectionCollection.insertOne(defaultContactData);
          contactSection = defaultContactData;
        }

        res.status(200).send({
          success: true,
          data: contactSection,
          message: "Contact section data fetched successfully",
        });
      } catch (error) {
        console.error("Error fetching contact section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch contact section data",
          error: error.message,
        });
      }
    });

    // CREATE/UPDATE contact section data
    app.put("/api/contact-section", async (req, res) => {
      try {
        const {
          title,
          subtitle,
          backgroundImage,
          starImage,
          contactImage,
          formTitle,
          buttonText,
          isActive,
        } = req.body;

        // Validate required fields
        if (!title) {
          return res.status(400).send({
            success: false,
            message: "Title is required",
          });
        }

        const contactSectionData = {
          title: title.trim(),
          subtitle: subtitle || "",
          backgroundImage: backgroundImage || "",
          starImage: starImage || "",
          contactImage: contactImage || "",
          formTitle: formTitle || "",
          buttonText: buttonText || "",
          isActive: typeof isActive === "boolean" ? isActive : true,
          updatedAt: new Date(),
        };

        // Check if a document already exists
        const existingSection = await contactSectionCollection.findOne({});
        if (existingSection) {
          // Update existing document
          await contactSectionCollection.updateOne(
            {},
            { $set: contactSectionData }
          );
        } else {
          // Create new document if one doesn't exist
          contactSectionData.createdAt = new Date();
          await contactSectionCollection.insertOne(contactSectionData);
        }

        // Fetch and return updated data
        const updatedSection = await contactSectionCollection.findOne({});
        res.status(200).send({
          success: true,
          message: "Contact section updated successfully",
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error updating contact section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update contact section data",
          error: error.message,
        });
      }
    });

    // PATCH - Toggle contact section active status
    app.patch("/api/contact-section/toggle", async (req, res) => {
      try {
        const existingSection = await contactSectionCollection.findOne({});
        if (!existingSection) {
          return res.status(404).send({
            success: false,
            message: "Contact section not found",
          });
        }

        const newActiveStatus = !existingSection.isActive;
        await contactSectionCollection.updateOne(
          {},
          {
            $set: {
              isActive: newActiveStatus,
              updatedAt: new Date(),
            },
          }
        );

        const updatedSection = await contactSectionCollection.findOne({});
        res.status(200).send({
          success: true,
          message: `Contact section ${
            newActiveStatus ? "activated" : "deactivated"
          } successfully`,
          data: updatedSection,
        });
      } catch (error) {
        console.error("Error toggling contact section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to toggle contact section status",
          error: error.message,
        });
      }
    });

    // DELETE contact section (soft delete by setting isActive to false)
    app.delete("/api/contact-section", async (req, res) => {
      try {
        const existingSection = await contactSectionCollection.findOne({});
        if (!existingSection) {
          return res.status(404).send({
            success: false,
            message: "Contact section not found",
          });
        }

        await contactSectionCollection.updateOne(
          {},
          {
            $set: {
              isActive: false,
              updatedAt: new Date(),
            },
          }
        );

        res.status(200).send({
          success: true,
          message: "Contact section deactivated successfully",
        });
      } catch (error) {
        console.error("Error deactivating contact section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to deactivate contact section",
          error: error.message,
        });
      }
    });

    // POST - Reset contact section to default
    app.post("/api/contact-section/reset", async (req, res) => {
      try {
        // Delete existing document
        await contactSectionCollection.deleteMany({});

        // Insert fresh default data
        const resetData = { ...defaultContactData };
        resetData.createdAt = new Date();
        resetData.updatedAt = new Date();
        await contactSectionCollection.insertOne(resetData);

        const newSection = await contactSectionCollection.findOne({});
        res.status(200).send({
          success: true,
          message: "Contact section reset to default successfully",
          data: newSection,
        });
      } catch (error) {
        console.error("Error resetting contact section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to reset contact section",
          error: error.message,
        });
      }
    });

    /* ===============================
   FOOTER API ENDPOINTS
=============================== */

    // Default data for Footer
    const defaultFooterData = {
      shapes: {
        circle: "assets/img/footer/circle.png",
        circle2: "assets/img/footer/circle-2.png",
      },
      logo: {
        image:
          "https://attherate.dev/host-image/uploads/1764742199_attherate-logo.png",
        link: "/",
      },
      description:
        "Your trusted dropshipping store for trending and high-quality products. We source items from reliable global suppliers and deliver them directly to your doorstep with secure payments and fast worldwide shipping. Shop with confidence and enjoy a smooth online shopping experience.",
      companyLinks: [
        {
          id: 1,
          text: "Home",
          link: "/",
        },
      ],
      socialLinks: [
        {
          id: 1,
          icon: "fa-brands fa-discord",
          link: "#",
        },
        {
          id: 2,
          icon: "fa-brands fa-facebook-f",
          link: "#",
        },
        {
          id: 3,
          icon: "fa-brands fa-linkedin-in",
          link: "#",
        },
        {
          id: 4,
          icon: "fa-brands fa-youtube",
          link: "#",
        },
      ],
      copyright: `© ${new Date().getFullYear()} Your Store — All Rights Reserved.`,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // GET footer data
    app.get("/api/footer", async (req, res) => {
      try {
        let footer = await footerCollection.findOne({});

        // If no data exists, create default data
        if (!footer) {
          await footerCollection.insertOne(defaultFooterData);
          footer = defaultFooterData;
        }

        res.status(200).send({
          success: true,
          data: footer,
          message: "Footer data fetched successfully",
        });
      } catch (error) {
        console.error("Error fetching footer:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch footer data",
          error: error.message,
        });
      }
    });

    // CREATE/UPDATE footer data
    app.put("/api/footer", async (req, res) => {
      try {
        const {
          shapes,
          logo,
          description,
          companyLinks,
          socialLinks,
          copyright,
          isActive,
        } = req.body;

        // Validate required fields
        if (!companyLinks || !Array.isArray(companyLinks)) {
          return res.status(400).send({
            success: false,
            message: "Company links array is required",
          });
        }

        if (!socialLinks || !Array.isArray(socialLinks)) {
          return res.status(400).send({
            success: false,
            message: "Social links array is required",
          });
        }

        const footerData = {
          shapes: shapes || defaultFooterData.shapes,
          logo: logo || defaultFooterData.logo,
          description: description || defaultFooterData.description,
          companyLinks: companyLinks,
          socialLinks: socialLinks,
          copyright: copyright || defaultFooterData.copyright,
          isActive: typeof isActive === "boolean" ? isActive : true,
          updatedAt: new Date(),
        };

        // Check if a document already exists
        const existingFooter = await footerCollection.findOne({});

        if (existingFooter) {
          // Update existing document
          await footerCollection.updateOne({}, { $set: footerData });
        } else {
          // Create new document if one doesn't exist
          footerData.createdAt = new Date();
          await footerCollection.insertOne(footerData);
        }

        // Fetch and return updated data
        const updatedFooter = await footerCollection.findOne({});

        res.status(200).send({
          success: true,
          message: "Footer updated successfully",
          data: updatedFooter,
        });
      } catch (error) {
        console.error("Error updating footer:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update footer data",
          error: error.message,
        });
      }
    });

    // PATCH - Toggle footer active status
    app.patch("/api/footer/toggle", async (req, res) => {
      try {
        const existingFooter = await footerCollection.findOne({});

        if (!existingFooter) {
          return res.status(404).send({
            success: false,
            message: "Footer not found",
          });
        }

        const newActiveStatus = !existingFooter.isActive;

        await footerCollection.updateOne(
          {},
          {
            $set: {
              isActive: newActiveStatus,
              updatedAt: new Date(),
            },
          }
        );

        const updatedFooter = await footerCollection.findOne({});

        res.status(200).send({
          success: true,
          message: `Footer ${
            newActiveStatus ? "activated" : "deactivated"
          } successfully`,
          data: updatedFooter,
        });
      } catch (error) {
        console.error("Error toggling footer:", error);
        res.status(500).send({
          success: false,
          message: "Failed to toggle footer status",
          error: error.message,
        });
      }
    });

    // DELETE footer (soft delete by setting isActive to false)
    app.delete("/api/footer", async (req, res) => {
      try {
        const existingFooter = await footerCollection.findOne({});

        if (!existingFooter) {
          return res.status(404).send({
            success: false,
            message: "Footer not found",
          });
        }

        await footerCollection.updateOne(
          {},
          {
            $set: {
              isActive: false,
              updatedAt: new Date(),
            },
          }
        );

        res.status(200).send({
          success: true,
          message: "Footer deactivated successfully",
        });
      } catch (error) {
        console.error("Error deactivating footer:", error);
        res.status(500).send({
          success: false,
          message: "Failed to deactivate footer",
          error: error.message,
        });
      }
    });

    // POST - Reset footer to default
    app.post("/api/footer/reset", async (req, res) => {
      try {
        // Delete existing document
        await footerCollection.deleteMany({});

        // Insert fresh default data
        const resetData = { ...defaultFooterData };
        resetData.createdAt = new Date();
        resetData.updatedAt = new Date();

        await footerCollection.insertOne(resetData);

        const newFooter = await footerCollection.findOne({});

        res.status(200).send({
          success: true,
          message: "Footer reset to default successfully",
          data: newFooter,
        });
      } catch (error) {
        console.error("Error resetting footer:", error);
        res.status(500).send({
          success: false,
          message: "Failed to reset footer",
          error: error.message,
        });
      }
    });

    // Add this to your server.js file after the existing collections

    const offcanvasInfoCollection = client
      .db("marketPlaceDB")
      .collection("offcanvasInfo");

    // Default data for Offcanvas Information
    const defaultOffcanvasInfoData = {
      logo: {
        image:
          "https://attherate.dev/host-image/uploads/1764742199_attherate-logo.png",
        link: "/",
      },
      description:
        'Your trusted dropshipping store for trending and high-quality products. We source items from reliable global suppliers and deliver them directly to your doorstep at competitive prices. Enjoy secure payments, fast worldwide shipping, and a smooth online shopping experience. Discover our latest collections and exclusive deals — shop now at <a href="https://yourstore.com" target="_blank" rel="noopener noreferrer">yourstore.com</a>.',
      contactInfo: [
        {
          id: 1,
          icon: "fal fa-map-marker-alt",
          text: "Global Warehouse Network",
          link: "#",
          target: "_blank",
        },
        {
          id: 2,
          icon: "fal fa-envelope",
          text: "support@yourstore.com",
          link: "mailto:support@yourstore.com",
          target: "_self",
        },
        {
          id: 3,
          icon: "fal fa-clock",
          text: "24/7 Customer Support",
          link: "#",
          target: "_blank",
        },
        {
          id: 4,
          icon: "far fa-phone",
          text: "+1 000 000 0000",
          link: "tel:+10000000000",
          target: "_self",
        },
      ],
      socialLinks: [
        {
          id: 1,
          icon: "fab fa-facebook-f",
          link: "#",
        },
        {
          id: 2,
          icon: "fab fa-twitter",
          link: "#",
        },
        {
          id: 3,
          icon: "fab fa-youtube",
          link: "#",
        },
        {
          id: 4,
          icon: "fab fa-linkedin-in",
          link: "#",
        },
      ],
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // GET offcanvas info data
    app.get("/api/offcanvas-info", async (req, res) => {
      try {
        let offcanvasInfo = await offcanvasInfoCollection.findOne({});

        // If no data exists, create default data
        if (!offcanvasInfo) {
          await offcanvasInfoCollection.insertOne(defaultOffcanvasInfoData);
          offcanvasInfo = defaultOffcanvasInfoData;
        }

        res.status(200).send({
          success: true,
          data: offcanvasInfo,
          message: "Offcanvas info data fetched successfully",
        });
      } catch (error) {
        console.error("Error fetching offcanvas info:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch offcanvas info data",
          error: error.message,
        });
      }
    });

    // CREATE/UPDATE offcanvas info data
    app.put("/api/offcanvas-info", async (req, res) => {
      try {
        const { logo, description, contactInfo, socialLinks, isActive } =
          req.body;

        // Validate required fields
        if (!contactInfo || !Array.isArray(contactInfo)) {
          return res.status(400).send({
            success: false,
            message: "Contact info array is required",
          });
        }

        if (!socialLinks || !Array.isArray(socialLinks)) {
          return res.status(400).send({
            success: false,
            message: "Social links array is required",
          });
        }

        const offcanvasInfoData = {
          logo: logo || defaultOffcanvasInfoData.logo,
          description: description || defaultOffcanvasInfoData.description,
          contactInfo: contactInfo,
          socialLinks: socialLinks,
          isActive: typeof isActive === "boolean" ? isActive : true,
          updatedAt: new Date(),
        };

        // Check if a document already exists
        const existingOffcanvasInfo = await offcanvasInfoCollection.findOne({});

        if (existingOffcanvasInfo) {
          // Update existing document
          await offcanvasInfoCollection.updateOne(
            {},
            { $set: offcanvasInfoData }
          );
        } else {
          // Create new document if one doesn't exist
          offcanvasInfoData.createdAt = new Date();
          await offcanvasInfoCollection.insertOne(offcanvasInfoData);
        }

        // Fetch and return updated data
        const updatedOffcanvasInfo = await offcanvasInfoCollection.findOne({});

        res.status(200).send({
          success: true,
          message: "Offcanvas info updated successfully",
          data: updatedOffcanvasInfo,
        });
      } catch (error) {
        console.error("Error updating offcanvas info:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update offcanvas info data",
          error: error.message,
        });
      }
    });

    // PATCH - Toggle offcanvas info active status
    app.patch("/api/offcanvas-info/toggle", async (req, res) => {
      try {
        const existingOffcanvasInfo = await offcanvasInfoCollection.findOne({});

        if (!existingOffcanvasInfo) {
          return res.status(404).send({
            success: false,
            message: "Offcanvas info not found",
          });
        }

        const newActiveStatus = !existingOffcanvasInfo.isActive;

        await offcanvasInfoCollection.updateOne(
          {},
          {
            $set: {
              isActive: newActiveStatus,
              updatedAt: new Date(),
            },
          }
        );

        const updatedOffcanvasInfo = await offcanvasInfoCollection.findOne({});

        res.status(200).send({
          success: true,
          message: `Offcanvas info ${
            newActiveStatus ? "activated" : "deactivated"
          } successfully`,
          data: updatedOffcanvasInfo,
        });
      } catch (error) {
        console.error("Error toggling offcanvas info:", error);
        res.status(500).send({
          success: false,
          message: "Failed to toggle offcanvas info status",
          error: error.message,
        });
      }
    });

    // DELETE offcanvas info (soft delete by setting isActive to false)
    app.delete("/api/offcanvas-info", async (req, res) => {
      try {
        const existingOffcanvasInfo = await offcanvasInfoCollection.findOne({});

        if (!existingOffcanvasInfo) {
          return res.status(404).send({
            success: false,
            message: "Offcanvas info not found",
          });
        }

        await offcanvasInfoCollection.updateOne(
          {},
          {
            $set: {
              isActive: false,
              updatedAt: new Date(),
            },
          }
        );

        res.status(200).send({
          success: true,
          message: "Offcanvas info deactivated successfully",
        });
      } catch (error) {
        console.error("Error deactivating offcanvas info:", error);
        res.status(500).send({
          success: false,
          message: "Failed to deactivate offcanvas info",
          error: error.message,
        });
      }
    });

    // POST - Reset offcanvas info to default
    app.post("/api/offcanvas-info/reset", async (req, res) => {
      try {
        // Delete existing document
        await offcanvasInfoCollection.deleteMany({});

        // Insert fresh default data
        const resetData = { ...defaultOffcanvasInfoData };
        resetData.createdAt = new Date();
        resetData.updatedAt = new Date();

        await offcanvasInfoCollection.insertOne(resetData);

        const newOffcanvasInfo = await offcanvasInfoCollection.findOne({});

        res.status(200).send({
          success: true,
          message: "Offcanvas info reset to default successfully",
          data: newOffcanvasInfo,
        });
      } catch (error) {
        console.error("Error resetting offcanvas info:", error);
        res.status(500).send({
          success: false,
          message: "Failed to reset offcanvas info",
          error: error.message,
        });
      }
    });

    const bannerSectionTopCollection = client
      .db("marketPlaceDB")
      .collection("bannerSectionTop");

    // Default data for BannerSectionTop
    const defaultBannerSectionTopData = {
      backgroundImage:
        "https://aiforge.baseecom.com/assets/img/hero/hero-4.jpg",
      title:
        "<span>Shop</span> trending products <span>with</span> fast worldwide delivery",
      description:
        "Explore high-quality, trending products sourced from trusted suppliers and delivered directly to your doorstep at competitive prices.",
      button: {
        text: "About Us",
        link: "/about",
        icon: "fa-sharp fa-regular fa-arrow-up-right",
      },
      images: [
        {
          id: 1,
          src: "/assets/img/hero/02.jpg",
          alt: "img",
          style: "style-2",
          delay: ".3s",
        },
        {
          id: 2,
          src: "/assets/img/hero/03.jpg",
          alt: "img",
          style: "",
          delay: ".5s",
        },
        {
          id: 3,
          src: "/assets/img/hero/04.jpg",
          alt: "img",
          style: "style-3",
          delay: ".7s",
        },
      ],
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // GET banner section top data
    app.get("/api/banner-section-top", async (req, res) => {
      try {
        let bannerSectionTop = await bannerSectionTopCollection.findOne({});

        // If no data exists, create default data
        if (!bannerSectionTop) {
          await bannerSectionTopCollection.insertOne(
            defaultBannerSectionTopData
          );
          bannerSectionTop = defaultBannerSectionTopData;
        }

        res.status(200).send({
          success: true,
          data: bannerSectionTop,
          message: "Banner section top data fetched successfully",
        });
      } catch (error) {
        console.error("Error fetching banner section top:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch banner section top data",
          error: error.message,
        });
      }
    });

    // CREATE/UPDATE banner section top data
    app.put("/api/banner-section-top", async (req, res) => {
      try {
        const {
          backgroundImage,
          title,
          description,
          button,
          images,
          isActive,
        } = req.body;

        // Validate required fields
        if (!images || !Array.isArray(images)) {
          return res.status(400).send({
            success: false,
            message: "Images array is required",
          });
        }

        const bannerSectionTopData = {
          backgroundImage:
            backgroundImage || defaultBannerSectionTopData.backgroundImage,
          title: title || defaultBannerSectionTopData.title,
          description: description || defaultBannerSectionTopData.description,
          button: button || defaultBannerSectionTopData.button,
          images: images,
          isActive: typeof isActive === "boolean" ? isActive : true,
          updatedAt: new Date(),
        };

        // Check if a document already exists
        const existingBannerSectionTop =
          await bannerSectionTopCollection.findOne({});

        if (existingBannerSectionTop) {
          // Update existing document
          await bannerSectionTopCollection.updateOne(
            {},
            { $set: bannerSectionTopData }
          );
        } else {
          // Create new document if one doesn't exist
          bannerSectionTopData.createdAt = new Date();
          await bannerSectionTopCollection.insertOne(bannerSectionTopData);
        }

        // Fetch and return updated data
        const updatedBannerSectionTop =
          await bannerSectionTopCollection.findOne({});

        res.status(200).send({
          success: true,
          message: "Banner section top updated successfully",
          data: updatedBannerSectionTop,
        });
      } catch (error) {
        console.error("Error updating banner section top:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update banner section top data",
          error: error.message,
        });
      }
    });

    // PATCH - Toggle banner section top active status
    app.patch("/api/banner-section-top/toggle", async (req, res) => {
      try {
        const existingBannerSectionTop =
          await bannerSectionTopCollection.findOne({});

        if (!existingBannerSectionTop) {
          return res.status(404).send({
            success: false,
            message: "Banner section top not found",
          });
        }

        const newActiveStatus = !existingBannerSectionTop.isActive;

        await bannerSectionTopCollection.updateOne(
          {},
          {
            $set: {
              isActive: newActiveStatus,
              updatedAt: new Date(),
            },
          }
        );

        const updatedBannerSectionTop =
          await bannerSectionTopCollection.findOne({});

        res.status(200).send({
          success: true,
          message: `Banner section top ${
            newActiveStatus ? "activated" : "deactivated"
          } successfully`,
          data: updatedBannerSectionTop,
        });
      } catch (error) {
        console.error("Error toggling banner section top:", error);
        res.status(500).send({
          success: false,
          message: "Failed to toggle banner section top status",
          error: error.message,
        });
      }
    });

    // DELETE banner section top (soft delete by setting isActive to false)
    app.delete("/api/banner-section-top", async (req, res) => {
      try {
        const existingBannerSectionTop =
          await bannerSectionTopCollection.findOne({});

        if (!existingBannerSectionTop) {
          return res.status(404).send({
            success: false,
            message: "Banner section top not found",
          });
        }

        await bannerSectionTopCollection.updateOne(
          {},
          {
            $set: {
              isActive: false,
              updatedAt: new Date(),
            },
          }
        );

        res.status(200).send({
          success: true,
          message: "Banner section top deactivated successfully",
        });
      } catch (error) {
        console.error("Error deactivating banner section top:", error);
        res.status(500).send({
          success: false,
          message: "Failed to deactivate banner section top",
          error: error.message,
        });
      }
    });

    // POST - Reset banner section top to default
    app.post("/api/banner-section-top/reset", async (req, res) => {
      try {
        // Delete existing document
        await bannerSectionTopCollection.deleteMany({});

        // Insert fresh default data
        const resetData = { ...defaultBannerSectionTopData };
        resetData.createdAt = new Date();
        resetData.updatedAt = new Date();

        await bannerSectionTopCollection.insertOne(resetData);

        const newBannerSectionTop = await bannerSectionTopCollection.findOne(
          {}
        );

        res.status(200).send({
          success: true,
          message: "Banner section top reset to default successfully",
          data: newBannerSectionTop,
        });
      } catch (error) {
        console.error("Error resetting banner section top:", error);
        res.status(500).send({
          success: false,
          message: "Failed to reset banner section top",
          error: error.message,
        });
      }
    });

    /*  */

    app.get("/item-orders", async (req, res) => {
      const userEmail = req.query.userEmail;
      const query = {};
      if (userEmail) {
        query.customerEmail = userEmail;
      }
      const cursor = itemsOrderCollection.find(query);
      const orders = await cursor.toArray();
      res.send(orders);
    });

    app.get("/item-order/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const order = await itemsOrderCollection.findOne(query);
      res.send(order);
    });

    app.delete("/item-order/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await itemsOrderCollection.deleteOne(query);
      if (result.deletedCount === 1) {
        res.send({ success: true });
      } else {
        res.status(404).send({ success: false, message: "Order not found" });
      }
    });
    // Update your existing update-payment-status endpoint
    // app.put("/item-update-payment-status/:id", async (req, res) => {
    //   try {
    //     const id = req.params.id;
    //     const update = req.body;

    //     if (!ObjectId.isValid(id)) {
    //       return res.status(400).json({ error: "Invalid order ID format" });
    //     }

    //     const filter = { _id: new ObjectId(id) };
    //     const updatedDoc = {
    //       $set: {
    //         paypalTransactionID: update.paypalTransactionID,
    //         payerEmail: update.payerEmail,
    //         captureTime: update.captureTime,
    //         paymentStatus: update.status,
    //         orderStatus: update.orderStatus,
    //         paymentMethod: update.paymentMethod,
    //         updatedAt: new Date(),
    //       },
    //     };

    //     const result = await itemsOrderCollection.updateOne(filter, updatedDoc);

    //     if (result.matchedCount === 0) {
    //       return res.status(404).json({
    //         error: "Order not found",
    //         matchedCount: result.matchedCount,
    //         modifiedCount: result.modifiedCount,
    //       });
    //     }

    //     // ✅ Respond to client first
    //     res.json({
    //       success: true,
    //       matchedCount: result.matchedCount,
    //       modifiedCount: result.modifiedCount,
    //       acknowledged: result.acknowledged,
    //       message:
    //         result.modifiedCount > 0
    //           ? "Order updated successfully"
    //           : "Order found but no changes applied",
    //     });

    //     // ✅ Continue in background: Fetch updated order and send confirmation email
    //     const order = await itemsOrderCollection.findOne(filter);

    //     if (order?.customerEmail) {
    //       const mailOptions = {
    //         from: process.env.MY_EMAIL,
    //         to: order.customerEmail,
    //         subject: `✅ Payment Successful - ${order.packageName}`,
    //         html: `
    //       <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; background: #ffffff; border: 1px solid #eaeaea; border-radius: 8px;">
    //         <h2 style="color: #28a745;">Payment Confirmed</h2>
    //         <p>Dear ${order.customerName || "Customer"},</p>
    //         <p>Thank you for your purchase! Your payment was successful and your order is now complete.</p>
    //         <hr>
    //         <h3>🧾 Order Summary</h3>
    //         <p><strong>Order ID:</strong> ${order.orderId}</p>
    //         <p><strong>Package:</strong> ${order.packageName}</p>
    //         <p><strong>Amount Paid:</strong> $${order.totalPrice} USD</p>
    //         <p><strong>Payment Method:</strong> ${order.paymentMethod}</p>
    //         ${
    //           order.MembershipValidity
    //             ? `<p><strong>Membership Validity:</strong> Until ${new Date(
    //                 order.MembershipValidity
    //               ).toLocaleDateString()}</p>`
    //             : ""
    //         }
    //         <hr>
    //         <p style="color: #888;">Thanks again!<br>Your Team</p>
    //       </div>
    //     `,
    //       };

    //       await transporter.sendMail(mailOptions);
    //       console.log("✅ Confirmation email sent to:", order.customerEmail);
    //     }
    //   } catch (error) {
    //     console.error("❌ Error updating status or sending email:", error);
    //     // No need to call res.json again since response is already sent
    //   }
    // });
    app.put("/item-update-payment-status/:id", async (req, res) => {
      try {
        const id = req.params.id;
        const update = req.body;
        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ error: "Invalid order ID format" });
        }

        const filter = { _id: new ObjectId(id) };

        // First, get the order details to check if it has credits
        const order = await itemsOrderCollection.findOne(filter);

        if (!order) {
          return res.status(404).json({ error: "Order not found" });
        }

        const updatedDoc = {
          $set: {
            paypalTransactionID: update.paypalTransactionID,
            payerEmail: update.payerEmail,
            captureTime: update.captureTime,
            paymentStatus: update.status,
            orderStatus: update.orderStatus,
            paymentMethod: update.paymentMethod,
            updatedAt: new Date(),
          },
        };

        const result = await itemsOrderCollection.updateOne(filter, updatedDoc);

        // If payment is successful and order has credits, update user balance
        if (update.status === "Paid" && order.credit) {
          try {
            // Update user's credit balance
            await usersCollection.updateOne(
              { UserEmail: order.customerEmail },
              { $inc: { currentBalance: Number(order.credit) } }
            );

            console.log(
              `Added ${order.credit} credits to user ${order.customerEmail}`
            );
          } catch (creditError) {
            console.error("Error updating user credits:", creditError);
            // We don't return an error here because the payment was successful
            // We just log the error for debugging
          }
        }

        // ✅ Respond to client first
        res.json({
          success: true,
          matchedCount: result.matchedCount,
          modifiedCount: result.modifiedCount,
          acknowledged: result.acknowledged,
          message:
            result.modifiedCount > 0
              ? "Order updated successfully"
              : "Order found but no changes applied",
        });

        // ✅ Continue in background: Send confirmation email
        if (order?.customerEmail) {
          const mailOptions = {
            from: process.env.MY_EMAIL,
            to: order.customerEmail,
            subject: `✅ Payment Successful - ${order.packageName}`,
            html: `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; background: #ffffff; border: 1px solid #eaeaea; border-radius: 8px;">
            <h2 style="color: #28a745;">Payment Confirmed</h2>
            <p>Dear ${order.customerName || "Customer"},</p>
            <p>Thank you for your purchase! Your payment was successful and your order is now complete.</p>
            <hr>
            <h3>🧾 Order Summary</h3>
            <p><strong>Order ID:</strong> ${order.orderId}</p>
            <p><strong>Package:</strong> ${order.packageName}</p>
            <p><strong>Amount Paid:</strong> $${order.totalPrice} USD</p>
            <p><strong>Payment Method:</strong> ${order.paymentMethod}</p>
            ${
              order.credit
                ? `<p><strong>Credits Added:</strong> ${order.credit} credits</p>`
                : ""
            }
            
            <hr>
            <p style="color: #888;">Thanks again!<br>– Support Team</p>
          </div>
        `,
          };

          await transporter.sendMail(mailOptions);
          console.log("✅ Confirmation email sent to:", order.customerEmail);
        }
      } catch (error) {
        console.error("❌ Error updating status or sending email:", error);
        // No need to call res.json again since response is already sent
      }
    });

    // Additional endpoint to verify order exists (for debugging)
    app.get("/verify-order/:id", async (req, res) => {
      try {
        const id = req.params.id;

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ error: "Invalid order ID format" });
        }

        const filter = { _id: new ObjectId(id) };
        const order = await itemsOrderCollection.findOne(filter);

        if (!order) {
          return res.status(404).json({ error: "Order not found" });
        }

        res.json({
          found: true,
          orderId: order._id,
          currentStatus: {
            paymentStatus: order.paymentStatus,
            orderStatus: order.orderStatus,
            paymentMethod: order.paymentMethod,
          },
        });
      } catch (error) {
        console.error("Error verifying order:", error);
        res.status(500).json({ error: "Internal server error" });
      }
    });

    /* paypal setting */
    app.get("/api/paypal-settings", async (req, res) => {
      try {
        // There should only be one document for PayPal settings
        const paypalSettings = await paypalCollection.findOne({});

        res.status(200).send({
          success: true,
          data: paypalSettings || {
            // Default PayPal settings if none exists in database
            clientId: "",
            mode: "sandbox", // or "live"
            currency: "USD",
            buttonStyles: {
              layout: "vertical",
              color: "blue",
              shape: "rect",
              label: "paypal",
            },
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        });
      } catch (error) {
        console.error("Error fetching PayPal settings:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch PayPal settings data",
        });
      }
    });

    // UPDATE PayPal settings
    app.put("/api/paypal-settings", async (req, res) => {
      try {
        let paypalSettingsData = req.body;

        // Remove _id field if present to avoid immutable field error
        if (paypalSettingsData._id) {
          const { _id, ...dataWithoutId } = paypalSettingsData;
          paypalSettingsData = dataWithoutId;
        }

        // Add updated timestamp
        paypalSettingsData.updatedAt = new Date();

        // Check if a document already exists
        const existingSettings = await paypalCollection.findOne({});

        if (existingSettings) {
          // Update existing document without modifying _id
          await paypalCollection.updateOne(
            { _id: existingSettings._id },
            { $set: paypalSettingsData }
          );
        } else {
          // Create new document if one doesn't exist
          paypalSettingsData.createdAt = new Date();
          await paypalCollection.insertOne(paypalSettingsData);
        }

        res.status(200).send({
          success: true,
          message: "PayPal settings updated successfully",
        });
      } catch (error) {
        console.error("Error updating PayPal settings:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update PayPal settings data",
          error: error.message,
        });
      }
    });

    // Endpoint to reset PayPal settings to default
    app.post("/api/paypal-settings/reset", async (req, res) => {
      try {
        // Delete existing document
        await paypalCollection.deleteMany({});

        // No need to insert default data - the GET endpoint will handle that

        res.status(200).send({
          success: true,
          message: "PayPal settings reset to default successfully",
        });
      } catch (error) {
        console.error("Error resetting PayPal settings:", error);
        res.status(500).send({
          success: false,
          message: "Failed to reset PayPal settings",
        });
      }
    });

    // TEST PayPal connection
    app.post("/api/paypal-settings/test-connection", async (req, res) => {
      try {
        const { clientId, clientSecret, mode } = req.body;

        // Here you would implement actual PayPal SDK connection test
        // This is a placeholder for demonstration
        const isValid =
          clientId && clientSecret && (mode === "sandbox" || mode === "live");

        if (isValid) {
          res.status(200).send({
            success: true,
            message: "Connection to PayPal API successful",
          });
        } else {
          res.status(400).send({
            success: false,
            message: "Invalid PayPal credentials or configuration",
          });
        }
      } catch (error) {
        console.error("Error testing PayPal connection:", error);
        res.status(500).send({
          success: false,
          message: "Failed to test PayPal connection",
          error: error.message,
        });
      }
    });

    /*Create a new collection for the CollaborationSection */

    const FooterSectionCollection = client
      .db("marketPlaceDB")
      .collection("FooterSection");
    // GET footer section data
    app.get("/api/footer-section", async (req, res) => {
      try {
        // There should only be one document for the footer section
        const footerSection = await FooterSectionCollection.findOne({});

        res.status(200).send({
          success: true,
          data: footerSection || {
            // Default footer data if none exists in database
            logo: {
              src: "https://attherate.dev/host-image/uploads/1748934672_HuntCrow-Logo-1.png",
              alt: "Footer Logo",
            },
            description:
              "A Magical Tool to Optimize you content for the first know who you're targeting. Identify your target audience.",
            companyLinks: [
              { id: 1, text: "Sign in", url: "login.html" },
              { id: 2, text: "Register", url: "create-account.html" },
              { id: 3, text: "Pricing", url: "about.html" },
              { id: 4, text: "Privacy Policy", url: "about.html" },
              { id: 5, text: "Career", url: "career.html" },
            ],
            resourceLinks: [
              { id: 1, text: "AI writer", url: "about.html" },
              { id: 2, text: "Businesses AI", url: "about.html" },
              { id: 3, text: "AI Blog writer", url: "about.html" },
              { id: 4, text: "AI Content Creator", url: "about.html" },
              { id: 5, text: "AI Copy", url: "about.html" },
              { id: 6, text: "Article write", url: "blog.html" },
            ],
            newsletterTitle: "Social Info",
            newsletterPlaceholder: "Inter Your Email",
            socialLinks: [
              { id: 1, icon: "icon-social-1", url: "#" },
              { id: 2, icon: "icon-social-2", url: "#" },
              { id: 3, icon: "icon-social-3", url: "#" },
              { id: 4, icon: "icon-social-4", url: "#" },
              { id: 5, icon: "icon-social-5", url: "#" },
            ],
            copyright: "Copyright © 2025. All Rights Reserved.",
          },
        });
      } catch (error) {
        console.error("Error fetching footer section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to fetch footer section data",
        });
      }
    });

    // UPDATE footer section data
    app.put("/api/footer-section", async (req, res) => {
      try {
        let footerSectionData = req.body;

        // Remove _id field if present to avoid immutable field error
        if (footerSectionData._id) {
          const { _id, ...dataWithoutId } = footerSectionData;
          footerSectionData = dataWithoutId;
        }

        // Add updated timestamp
        footerSectionData.updatedAt = new Date();

        // Check if a document already exists
        const existingSection = await FooterSectionCollection.findOne({});

        if (existingSection) {
          // Update existing document without modifying _id
          await FooterSectionCollection.updateOne(
            { _id: existingSection._id },
            { $set: footerSectionData }
          );
        } else {
          // Create new document if one doesn't exist
          footerSectionData.createdAt = new Date();
          await FooterSectionCollection.insertOne(footerSectionData);
        }

        res.status(200).send({
          success: true,
          message: "Footer section updated successfully",
        });
      } catch (error) {
        console.error("Error updating footer section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to update footer section data",
          error: error.message,
        });
      }
    });

    // OPTIONAL: Endpoint to reset footer section to default
    app.post("/api/footer-section/reset", async (req, res) => {
      try {
        // Delete existing document
        await FooterSectionCollection.deleteMany({});

        // No need to insert default data - the GET endpoint will handle that

        res.status(200).send({
          success: true,
          message: "Footer section reset to default successfully",
        });
      } catch (error) {
        console.error("Error resetting footer section:", error);
        res.status(500).send({
          success: false,
          message: "Failed to reset footer section",
        });
      }
    });

    /* usersCollection */
    app.get("/api/user-profile", async (req, res) => {
      try {
        const { email } = req.query;
        if (!email) {
          return res.status(400).json({ error: "Email is required" });
        }

        const userProfile = await usersCollection.findOne({ UserEmail: email });
        if (!userProfile) {
          return res.status(404).json({ error: "User not found" });
        }

        // Return only necessary user information
        return res.json({
          userRole: userProfile.userRole,
          userName: userProfile.userName,
          profileURL: userProfile.profileURL,
          userEmail: userProfile.UserEmail,
          profileURL: userProfile.profileURL,
          id: userProfile._id,
        });
      } catch (error) {
        console.error("Error fetching user profile:", error);
        res.status(500).json({ error: "Internal server error" });
      }
    });

    // Create new user with initial credits
    app.post("/api/create-user", async (req, res) => {
      try {
        const { userName, userEmail, profileURL } = req.body;
        // Check if user already exists
        const existingUser = await usersCollection.findOne({
          UserEmail: userEmail,
        });
        if (existingUser) {
          return res.status(400).json({ error: "User already exists" });
        }
        // New user document with initial credits
        const newUser = {
          userName: userName,
          UserEmail: userEmail,
          profileURL: profileURL || "https://placehold.co/60x40?text=Image",
          userRole: "member",
          userMembership: "free",
          currentBalance: 20,
          createdAt: new Date(),
        };
        const result = await usersCollection.insertOne(newUser);
        res.status(201).json({
          success: true,
          userId: result.insertedId,
          message: "User created successfully with 20 free credits",
        });
      } catch (error) {
        console.error("Error creating user:", error);
        res.status(500).json({ error: "Internal server error" });
      }
    });

    app.get("/users", async (req, res) => {
      const userEmail = req.query.userEmail;
      const query = {};
      if (userEmail) {
        query.UserEmail = userEmail;
      }
      const cursor = usersCollection.find(query);
      const orders = await cursor.toArray();
      res.send(orders);
    });

    // GET /users/admins
    app.get("/users/admins", async (req, res) => {
      try {
        const admins = await usersCollection
          .find({ userRole: "Admin" })
          .toArray();
        res.status(200).json(admins);
      } catch (error) {
        res.status(500).json({ message: "Failed to fetch admin users", error });
      }
    });

    app.get("/user-profile", async (req, res) => {
      const userEmail = req.query.UserEmail;
      const query = {
        UserEmail: userEmail,
      };

      try {
        const cursor = usersCollection.find(query);
        const users = await cursor.toArray();
        res.send(users);
      } catch (error) {
        console.error("Error fetching user data:", error);
        res.status(500).send({ message: "Error fetching user data" });
      }
    });

    app.get("/user/:id", async (req, res) => {
      const id = req.params.id;
      if (!id || id.length !== 24) {
        return res.status(400).send("Invalid id format");
      }
      try {
        const query = { _id: ObjectId(id) };
        const user = await usersCollection.findOne(query);
        res.send(user);
      } catch (error) {
        console.error("Error fetching user:", error);
        res.status(500).send("Internal Server Error");
      }
    });

    app.put("/update-user/:id", async (req, res) => {
      const id = req.params.id;
      const edit = req.body;
      const filter = { _id: ObjectId(id) };
      const options = { upsert: true };
      const updatedDoc = {
        $set: {
          userName: edit.userName,
          profileURL: edit.profileURL,
          currentBalance: edit.currentBalance,
          userRole: edit.userRole,
          UserEmail: edit.UserEmail,
          address: edit.address,
          city: edit.city,
          country: edit.country,
        },
      };
      const result = await usersCollection.updateOne(
        filter,
        updatedDoc,
        options
      );
      res.send(result);
    });

    app.put("/update-user-profile/:id", async (req, res) => {
      const id = req.params.id;
      const edit = req.body;
      const filter = { _id: ObjectId(id) };
      const options = { upsert: true };
      const updatedDoc = {
        $set: {
          userName: edit.userName,
          aboutMe: edit.aboutMe,
          profileURL: edit.profileURL,
          address: edit.address,
          city: edit.city,
          country: edit.country,
          phone: edit.phone,
        },
      };
      const result = await usersCollection.updateOne(
        filter,
        updatedDoc,
        options
      );
      res.send(result);
    });
    // Update user endpoint
    app.put("/api/users/:id", async (req, res) => {
      try {
        const id = req.params.id;
        const updates = req.body;

        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ error: "Invalid user ID format" });
        }

        const filter = { _id: new ObjectId(id) };
        const updateDoc = {
          $set: {
            userName: updates.userName,
            UserEmail: updates.UserEmail,
            userRole: updates.userRole,
            userMembership: updates.userMembership,
            currentBalance: updates.currentBalance,
            updatedAt: new Date(),
          },
        };

        const result = await usersCollection.updateOne(filter, updateDoc);

        if (result.matchedCount === 0) {
          return res.status(404).json({ error: "User not found" });
        }

        res.status(200).json({
          success: true,
          message: "User updated successfully",
          modifiedCount: result.modifiedCount,
        });
      } catch (error) {
        console.error("Error updating user:", error);
        res.status(500).json({ error: "Internal server error" });
      }
    });

    // Delete user endpoint
    app.delete("/api/users/:id", async (req, res) => {
      try {
        const id = req.params.id;
        if (!ObjectId.isValid(id)) {
          return res.status(400).json({ error: "Invalid user ID format" });
        }
        const filter = { _id: new ObjectId(id) };
        const result = await usersCollection.deleteOne(filter);
        if (result.deletedCount === 0) {
          return res.status(404).json({ error: "User not found" });
        }
        res.status(200).json({
          success: true,
          message: "User deleted successfully",
        });
      } catch (error) {
        console.error("Error deleting user:", error);
        res.status(500).json({ error: "Internal server error" });
      }
    });
    // Update user credit balance after successful payment
    // app.put("/update-user-balance", async (req, res) => {
    //   try {
    //     const { userEmail, credit } = req.body;

    //     if (!userEmail || credit === undefined) {
    //       return res.status(400).json({
    //         success: false,
    //         message: "User email and credit amount are required",
    //       });
    //     }

    //     // Find the user
    //     const user = await usersCollection.findOne({ UserEmail: userEmail });

    //     if (!user) {
    //       return res.status(404).json({
    //         success: false,
    //         message: "User not found",
    //       });
    //     }

    //     // Convert credit to number if it's a string
    //     const creditToAdd = Number(credit);

    //     // Update user's currentBalance by adding the new credits
    //     const result = await usersCollection.updateOne(
    //       { UserEmail: userEmail },
    //       { $inc: { currentBalance: creditToAdd } }
    //     );

    //     if (result.modifiedCount > 0) {
    //       // Get the updated user to return the new balance
    //       const updatedUser = await usersCollection.findOne({
    //         UserEmail: userEmail,
    //       });

    //       return res.json({
    //         success: true,
    //         message: "User balance updated successfully",
    //         newBalance: updatedUser.currentBalance,
    //       });
    //     } else {
    //       return res.status(500).json({
    //         success: false,
    //         message: "Failed to update user balance",
    //       });
    //     }
    //   } catch (error) {
    //     console.error("Error updating user balance:", error);
    //     res.status(500).json({
    //       success: false,
    //       message: "Server error",
    //       error: error.message,
    //     });
    //   }
    // });
    app.put("/update-user-balance", async (req, res) => {
      try {
        const { userEmail, credit, orderId } = req.body;

        if (!userEmail || credit === undefined) {
          return res.status(400).json({
            success: false,
            message: "User email and credit amount are required",
          });
        }

        // CRITICAL: Check if this order already had credits added
        const order = await orderCollections.findOne({
          $or: [
            { orderId: orderId },
            { paymentId: orderId }, // In case you're passing paymentId
            { _id: orderId }, // In case you're passing MongoDB _id
          ],
        });

        // If order has creditsProcessed flag, don't add again
        if (order && order.creditsProcessed === true) {
          console.log(`Credits already processed for order: ${orderId}`);

          // Get current user balance
          const user = await usersCollection.findOne({ UserEmail: userEmail });

          return res.json({
            success: true,
            message: "Credits already added for this order",
            newBalance: user ? user.currentBalance : 0,
            alreadyProcessed: true,
          });
        }

        // Find the user
        const user = await usersCollection.findOne({ UserEmail: userEmail });
        if (!user) {
          return res.status(404).json({
            success: false,
            message: "User not found",
          });
        }

        // Convert credit to number
        const creditToAdd = Number(credit);

        console.log(
          `Adding ${creditToAdd} credits to ${userEmail} for order ${orderId}`
        );

        // Update user's currentBalance by adding the new credits
        const result = await usersCollection.updateOne(
          { UserEmail: userEmail },
          { $inc: { currentBalance: creditToAdd } }
        );

        if (result.modifiedCount > 0) {
          // IMPORTANT: Mark order as credits processed
          if (order) {
            await orderCollections.updateOne(
              { _id: order._id },
              { $set: { creditsProcessed: true, creditsAddedAt: new Date() } }
            );
          }

          // Get the updated user to return the new balance
          const updatedUser = await usersCollection.findOne({
            UserEmail: userEmail,
          });

          console.log(
            `Credits successfully added. New balance: ${updatedUser.currentBalance}`
          );

          return res.json({
            success: true,
            message: "User balance updated successfully",
            newBalance: updatedUser.currentBalance,
          });
        } else {
          return res.status(500).json({
            success: false,
            message: "Failed to update user balance",
          });
        }
      } catch (error) {
        console.error("Error updating user balance:", error);
        res.status(500).json({
          success: false,
          message: "Server error",
          error: error.message,
        });
      }
    });

    // ALSO UPDATE your update-payment-status endpoint:
    app.put("/update-payment-status/:id", async (req, res) => {
      try {
        const { id } = req.params;
        const {
          paypalTransactionID,
          payerEmail,
          captureTime,
          paymentId,
          orderId,
          status,
          orderStatus,
          paymentMethod,
          MembershipValidity,
        } = req.body;

        // Check if order is already processed
        const existingOrder = await orderCollections.findOne({
          _id: ObjectId(id),
        });

        if (!existingOrder) {
          return res.status(404).json({
            success: false,
            message: "Order not found",
          });
        }

        // If already paid and completed, don't process again
        if (
          existingOrder.paymentStatus === "Paid" &&
          existingOrder.orderStatus === "Completed"
        ) {
          console.log(`Order ${id} already processed`);
          return res.json({
            success: true,
            message: "Order already processed",
            alreadyProcessed: true,
          });
        }

        // Update order status
        const result = await orderCollections.updateOne(
          { _id: ObjectId(id) },
          {
            $set: {
              paypalTransactionID,
              payerEmail,
              captureTime,
              paymentStatus: status,
              orderStatus: orderStatus,
              paymentMethod,
              MembershipValidity,
              updatedAt: new Date(),
            },
          }
        );

        if (result.modifiedCount > 0) {
          res.json({
            success: true,
            message: "Payment status updated successfully",
          });
        } else {
          res.status(500).json({
            success: false,
            message: "Failed to update payment status",
          });
        }
      } catch (error) {
        console.error("Error updating payment status:", error);
        res.status(500).json({
          success: false,
          message: "Server error",
          error: error.message,
        });
      }
    });

    // SIMPLE ALTERNATIVE: If above doesn't work, use this even simpler approach
    // Create a new endpoint that does everything in one transaction:

    app.put("/process-payment-complete/:id", async (req, res) => {
      try {
        const { id } = req.params;
        const {
          paypalTransactionID,
          payerEmail,
          captureTime,
          paymentId,
          orderId,
          status,
          orderStatus,
          paymentMethod,
          MembershipValidity,
          userEmail,
          credit,
        } = req.body;

        // Get the order first
        const order = await orderCollections.findOne({ _id: ObjectId(id) });

        if (!order) {
          return res.status(404).json({
            success: false,
            message: "Order not found",
          });
        }

        // Check if already completely processed
        if (order.paymentStatus === "Paid" && order.creditsProcessed === true) {
          return res.json({
            success: true,
            message: "Payment already processed completely",
            alreadyProcessed: true,
          });
        }

        // Update order status
        await orderCollections.updateOne(
          { _id: ObjectId(id) },
          {
            $set: {
              paypalTransactionID,
              payerEmail,
              captureTime,
              paymentStatus: status,
              orderStatus: orderStatus,
              paymentMethod,
              MembershipValidity,
              creditsProcessed: true, // Mark credits as processed
              processedAt: new Date(),
            },
          }
        );

        // Add credits to user (only if not already processed)
        if (credit && !order.creditsProcessed) {
          const creditToAdd = Number(credit);
          await usersCollection.updateOne(
            { UserEmail: userEmail },
            { $inc: { currentBalance: creditToAdd } }
          );

          console.log(`Added ${creditToAdd} credits to ${userEmail}`);
        }

        // Update user membership
        await usersCollection.updateOne(
          { UserEmail: userEmail },
          {
            $set: {
              MembershipValidity: MembershipValidity,
              userMembership: "premium",
            },
          }
        );

        // Get updated user info
        const updatedUser = await usersCollection.findOne({
          UserEmail: userEmail,
        });

        res.json({
          success: true,
          message: "Payment processed successfully",
          newBalance: updatedUser.currentBalance,
        });
      } catch (error) {
        console.error("Error processing payment:", error);
        res.status(500).json({
          success: false,
          message: "Server error",
          error: error.message,
        });
      }
    });

    /* Get user data */
    app.get("/user-data", async (req, res) => {
      const userEmail = req.query.userEmail;
      const query = {};
      if (userEmail) {
        query.userEmail = userEmail;
      }
      try {
        const cursor = usersCollection.find(query);
        const users = await cursor.toArray();
        res.send(users);
      } catch (error) {
        console.error("Error fetching user data:", error);
        res.status(500).send({ message: "Error fetching user data" });
      }
    });

    // Deduct user balance endpoint
    app.put("/users/deduct-balance", async (req, res) => {
      try {
        const { email, deductAmount } = req.body;

        if (!email || deductAmount === undefined) {
          return res.status(400).json({
            success: false,
            message: "Email and deduct amount are required",
          });
        }
        // Replace db.collection with client.db().collection
        const user = await client
          .db("marketPlaceDB")
          .collection("users")
          .findOne({ UserEmail: email });

        if (!user) {
          return res.status(404).json({
            success: false,
            message: "User not found",
          });
        }

        if (user.currentBalance < deductAmount) {
          return res.status(400).json({
            success: false,
            message: "Insufficient balance",
          });
        }

        // Replace db.collection with client.db().collection
        const result = await client
          .db("marketPlaceDB")
          .collection("users")
          .updateOne(
            { UserEmail: email },
            { $inc: { currentBalance: -deductAmount } }
          );

        if (result.modifiedCount > 0) {
          return res.json({
            success: true,
            message: "Balance deducted successfully",
            newBalance: user.currentBalance - deductAmount,
          });
        } else {
          return res.status(500).json({
            success: false,
            message: "Failed to update balance",
          });
        }
      } catch (error) {
        console.error("Error deducting balance:", error);
        res.status(500).json({
          success: false,
          message: "Server error",
        });
      }
    });

    // Update user membership after successful payment
    app.put("/update-user-membership", async (req, res) => {
      try {
        const { userEmail, MembershipValidity, userMembership } = req.body;

        if (!userEmail || !MembershipValidity) {
          return res
            .status(400)
            .json({ error: "User email and membership validity are required" });
        }

        const filter = { UserEmail: userEmail };
        const updateDoc = {
          $set: {
            MembershipValidity: MembershipValidity,
            userMembership: userMembership || "premium",
          },
        };

        const result = await usersCollection.updateOne(filter, updateDoc);

        if (result.matchedCount === 0) {
          return res.status(404).json({ error: "User not found" });
        }

        res.status(200).json({
          success: true,
          message: "User membership updated successfully",
        });
      } catch (error) {
        console.error("Error updating user membership:", error);
        res.status(500).json({ error: "Internal server error" });
      }
    });

    /* packageCollections */

    app.post("/add-package", async (req, res) => {
      const package = req.body;
      const result = await packageCollections.insertOne(package);
      res.send(result);
    });

    app.get("/packages", async (req, res) => {
      const query = {};
      const cursor = packageCollections.find(query);
      const packages = await cursor.toArray();
      res.send(packages);
    });

    app.get("/package/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const package = await packageCollections.findOne(query);
      res.send(package);
    });

    app.put("/edit-package/:id", async (req, res) => {
      const id = req.params.id;
      const package = req.body;
      const filter = { _id: new ObjectId(id) };
      const options = { upsert: true };
      const updatedDoc = {
        $set: {
          packageName: package.packageName,
          price: package.price,
          credit: package.credit,
          pointOne: package.pointOne,
          pointTwo: package.pointTwo,
          pointThree: package.pointThree,
          pointFour: package.pointFour,
          pointFive: package.pointFive,
          pointSix: package.pointSix,
          pointSeven: package.pointSeven,
          pointEight: package.pointEight,
          pointNine: package.pointNine,
          pointTen: package.pointTen,
        },
      };

      const result = await packageCollections.updateOne(
        filter,
        updatedDoc,
        options
      );
      res.send(result);
    });

    /* Order */
    app.post("/new-order", async (req, res) => {
      const order = {
        ...req.body,
        createdAt: new Date(),
      };

      try {
        const result = await orderCollections.insertOne(order);

        // Send email to user
        const mailOptions = {
          from: process.env.MY_EMAIL,
          to: order.customerEmail,
          subject: `🎉 Order Confirmed - ${order.packageName}`,
          html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body {
              font-family: 'Segoe UI', sans-serif;
              background-color: #f4f4f4;
              margin: 0;
              padding: 0;
            }
            .container {
              background-color: #ffffff;
              margin: 40px auto;
              padding: 30px;
              max-width: 600px;
              border-radius: 8px;
              box-shadow: 0 0 10px rgba(0,0,0,0.05);
            }
            .header {
              text-align: center;
              padding-bottom: 20px;
              border-bottom: 1px solid #ddd;
            }
            .content {
              padding: 20px 0;
              color: #555;
            }
            .details {
              background-color: #f9f9f9;
              padding: 15px;
              border-radius: 5px;
              margin: 20px 0;
            }
            .details strong {
              display: inline-block;
              width: 140px;
            }
            .button {
              display: inline-block;
              padding: 12px 20px;
              margin-top: 20px;
              background-color: #007BFF;
              color: #fff;
              text-decoration: none;
              border-radius: 5px;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              font-size: 12px;
              color: #999;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h2>Order Confirmation</h2>
              <p>Hi ${order.customerName}, your order has been placed!</p>
            </div>
            <div class="content">
              <div class="details">
                <p><strong>Order ID:</strong> ${order.orderId}</p>
                <p><strong>Package Name:</strong> ${order.packageName}</p>
                <p><strong>Price:</strong> $${order.packagePrice}</p>
                <p><strong>Processing Fee:</strong> $${order.processingFee}</p>
                <p><strong>Total Price:</strong> $${order.totalPrice}</p>
                <p><strong>Order Date:</strong> ${order.orderDate}</p>
                <p><strong>Payment Status:</strong> ${order.paymentStatus}</p>
              </div>
              <p>If this wasn't you, please contact our support team immediately.</p>
            </div>
            <div class="footer">
              <p>Thank you for choosing us!<br> Support Team</p>
            </div>
          </div>
        </body>
        </html>
      `,
        };

        await transporter.sendMail(mailOptions);

        res.send(result);
      } catch (error) {
        console.error("Error placing order or sending email:", error);
        res.status(500).send({ error: "Failed to place order or send email" });
      }
    });

    app.get("/orders", async (req, res) => {
      const userEmail = req.query.userEmail;
      const query = {};
      if (userEmail) {
        query.customerEmail = userEmail;
      }
      const cursor = orderCollections.find(query);
      const orders = await cursor.toArray();
      res.send(orders);
    });

    app.get("/order/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const order = await orderCollections.findOne(query);
      res.send(order);
    });

    app.delete("/order/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const result = await orderCollections.deleteOne(query);
      if (result.deletedCount === 1) {
        res.send({ success: true });
      } else {
        res.status(404).send({ success: false, message: "Order not found" });
      }
    });

    // Update your existing update-payment-status
    // app.put("/update-payment-status/:id", async (req, res) => {
    //   try {
    //     const id = req.params.id;
    //     const update = req.body;

    //     const filter = { _id: ObjectId(id) };
    //     const options = { upsert: true };
    //     const updatedDoc = {
    //       $set: {
    //         paypalTransactionID: update.paypalTransactionID,
    //         payerEmail: update.payerEmail,
    //         captureTime: update.captureTime,
    //         paymentStatus: update.status,
    //         orderStatus: update.orderStatus,
    //         paymentMethod: update.paymentMethod,
    //         MembershipValidity: update.MembershipValidity,
    //       },
    //     };

    //     const result = await orderCollections.updateOne(
    //       filter,
    //       updatedDoc,
    //       options
    //     );

    //     // ✅ Respond immediately to client
    //     res.send(result);

    //     // ✅ Now fetch order data to send email
    //     const order = await orderCollections.findOne({ _id: ObjectId(id) });

    //     // ✅ Send confirmation email
    //     const mailOptions = {
    //       from: process.env.MY_EMAIL,
    //       to: order.customerEmail,
    //       subject: `✅ Payment Successful - ${order.packageName}`,
    //       html: `
    //     <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; background: #ffffff; border: 1px solid #eaeaea; border-radius: 8px;">
    //       <h2 style="color: #28a745;">Payment Confirmed</h2>
    //       <p>Dear ${order.customerName},</p>
    //       <p>Thank you for your purchase! Your payment was successful and your order is now complete.</p>
    //       <hr>
    //       <h3>🧾 Order Summary</h3>
    //       <p><strong>Order ID:</strong> ${order.orderId}</p>
    //       <p><strong>Package:</strong> ${order.packageName}</p>
    //       <p><strong>Amount Paid:</strong> $${order.totalPrice} USD</p>
    //       <p><strong>Payment Method:</strong> PayPal</p>
    //       <p><strong>Membership Validity:</strong> Until ${new Date(
    //         order.MembershipValidity
    //       ).toLocaleDateString()}</p>
    //       <hr>

    //       <p style="color: #888;">Thanks again!<br>– Support Team</p>
    //     </div>
    //   `,
    //     };

    //     await transporter.sendMail(mailOptions);
    //   } catch (error) {
    //     console.error("Error updating payment status or sending email:", error);
    //     // Don’t send error to client again since it’s already responded
    //   }
    // });
    app.put("/update-payment-status/:id", async (req, res) => {
      try {
        const id = req.params.id;
        const update = req.body;
        const filter = { _id: ObjectId(id) };
        const options = { upsert: true };

        // First, get the order details to check if it has credits
        const order = await orderCollections.findOne(filter);

        if (!order) {
          return res.status(404).json({ error: "Order not found" });
        }

        const updatedDoc = {
          $set: {
            paypalTransactionID: update.paypalTransactionID,
            payerEmail: update.payerEmail,
            captureTime: update.captureTime,
            paymentStatus: update.status,
            orderStatus: update.orderStatus,
            paymentMethod: update.paymentMethod,
            MembershipValidity: update.MembershipValidity,
          },
        };

        const result = await orderCollections.updateOne(
          filter,
          updatedDoc,
          options
        );

        // If payment is successful and order has credits, update user balance
        if (update.status === "Paid" && order.credit) {
          try {
            // Update user's credit balance
            await usersCollection.updateOne(
              { UserEmail: order.customerEmail },
              { $inc: { currentBalance: Number(order.credit) } }
            );

            console.log(
              `Added ${order.credit} credits to user ${order.customerEmail}`
            );
          } catch (creditError) {
            console.error("Error updating user credits:", creditError);
            // We don't return an error here because the payment was successful
            // We just log the error for debugging
          }
        }

        // ✅ Respond immediately to client
        res.send(result);

        // ✅ Now send confirmation email
        const mailOptions = {
          from: process.env.MY_EMAIL,
          to: order.customerEmail,
          subject: `✅ Payment Successful - ${order.packageName}`,
          html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: auto; padding: 20px; background: #ffffff; border: 1px solid #eaeaea; border-radius: 8px;">
          <h2 style="color: #28a745;">Payment Confirmed</h2>
          <p>Dear ${order.customerName},</p>
          <p>Thank you for your purchase! Your payment was successful and your order is now complete.</p>
          <hr>
          <h3>🧾 Order Summary</h3>
          <p><strong>Order ID:</strong> ${order.orderId}</p>
          <p><strong>Package:</strong> ${order.packageName}</p>
          <p><strong>Amount Paid:</strong> $${order.totalPrice} USD</p>
          <p><strong>Payment Method:</strong> PayPal</p>
          ${
            order.credit
              ? `<p><strong>Credits Added:</strong> ${order.credit} credits</p>`
              : ""
          }
         
          <hr>
          
          <p style="color: #888;">Thanks again!<br>– Support Team</p>
        </div>
      `,
        };

        await transporter.sendMail(mailOptions);
      } catch (error) {
        console.error("Error updating payment status or sending email:", error);
        // Don't send error to client again since it's already responded
      }
    });

    app.get("/order-by-id", async (req, res) => {
      const paymentId = req.query.paymentId;
      const query = { paymentId: paymentId };

      try {
        const order = await orderCollections.findOne(query);
        if (!order) {
          return res.status(404).send({ error: "Order not found" });
        }
        res.send(order);
      } catch (error) {
        console.error("Error fetching order by orderId", error);
        res
          .status(500)
          .send({ error: "An error occurred while fetching the order" });
      }
    });

    app.put("/payment-cancelled/:id", async (req, res) => {
      const id = req.params.id;
      const updateOrder = req.body;
      const filter = { _id: new ObjectId(id) };
      const options = { upsert: true };
      const updatedDoc = {
        $set: {
          paymentStatus: updateOrder.paymentStatus,
        },
      };
      const result = await orderCollections.updateOne(
        filter,
        updatedDoc,
        options
      );
      res.send(result);
    });

    app.put("/payment-received/:id", async (req, res) => {
      const id = req.params.id;
      const updateOrder = req.body;
      const filter = { _id: new ObjectId(id) };
      const options = { upsert: true };
      const updatedDoc = {
        $set: {
          paymentStatus: updateOrder.paymentStatus,
        },
      };

      const result = await orderCollections.updateOne(
        filter,
        updatedDoc,
        options
      );
      res.send(result);
    });

    /* supportMessageCollections */
    app.post("/new-support-message", async (req, res) => {
      try {
        const ticketData = req.body;
        const result = await supportMessageCollections.insertOne(ticketData);

        // Create transporter using environment variables
        const transporter = nodemailer.createTransport({
          host: "smtp.gmail.com",
          port: 587,
          secure: false,
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        });

        // Email to admin
        const adminEmailOptions = {
          from: process.env.MY_EMAIL,
          to: process.env.SUPPORT_EMAIL,
          subject: `New Support Ticket: ${ticketData.subject}`,
          html: `
        <div style="font-family: AFrial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
          <h2 style="color: #2563eb;">New Support Ticket</h2>
          <div style="background-color: #f0f7ff; padding: 12px; border-left: 4px solid #2563eb; margin-bottom: 20px;">
            <h3 style="margin-top: 0; color: #1e40af;">Subject: ${
              ticketData.subject
            }</h3>
          </div>
          <p><strong>From:</strong> ${ticketData.ticketUserName} (${
            ticketData.ticketUserEmail
          })</p>
        
          <p><strong>Message:</strong></p>
          <div style="background-color: #f8fafc; padding: 15px; border-radius: 5px; margin: 10px 0; border: 1px solid #e5e7eb;">
            ${ticketData.message}
          </div>
          <p><strong>Status:</strong> ${ticketData.ticketStatus}</p>
          <p><strong>Created At:</strong> ${new Date(
            ticketData.createdAt
          ).toLocaleString()}</p>
        </div>
      `,
        };

        // Email to user
        const userEmailOptions = {
          from: process.env.MY_EMAIL,
          to: ticketData.ticketUserEmail,
          subject: `Support Ticket Received: ${ticketData.subject}`,
          html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
          <h2 style="color: #2563eb;">Your Support Ticket Has Been Received</h2>
          <div style="background-color: #f0f7ff; padding: 12px; border-left: 4px solid #2563eb; margin-bottom: 20px;">
            <h3 style="margin-top: 0; color: #1e40af;">Subject: ${
              ticketData.subject
            }</h3>
          </div>
          <p>Dear ${ticketData.ticketUserName},</p>
          <p>Thank you for contacting our support team. Your ticket has been received and will be addressed by our team as soon as possible.</p>
          <p><strong>Your Message:</strong></p>
          <div style="background-color: #f8fafc; padding: 15px; border-radius: 5px; margin: 10px 0; border: 1px solid #e5e7eb;">
            ${ticketData.message}
          </div>
          <p><strong>Ticket Status:</strong> ${ticketData.ticketStatus}</p>
          <p><strong>Created At:</strong> ${new Date(
            ticketData.createdAt
          ).toLocaleString()}</p>
          <p>We'll notify you when there are updates to your ticket.</p>
        
        </div>
      `,
        };

        // Send both emails
        await transporter.sendMail(adminEmailOptions);
        await transporter.sendMail(userEmailOptions);

        res.status(200).send({
          success: true,
          message: "Support ticket created and notifications sent",
          result,
        });
      } catch (error) {
        console.error("Error creating support ticket:", error);
        res.status(500).send({
          success: false,
          message: "Failed to create support ticket",
          error: error.message,
        });
      }
    });
    // Second endpoint - Admin responding to a support ticket
    app.post("/admin-support-response", async (req, res) => {
      try {
        const {
          ticketId,
          responseMessage,
          adminName,
          adminEmail,
          userEmail,
          userName,
          subject,
          originalMessage,
          updatedStatus,
        } = req.body;

        // Update the ticket in the database
        const updateResult = await supportMessageCollections.updateOne(
          { _id: new ObjectId(ticketId) },
          {
            $push: {
              responses: {
                message: responseMessage,
                adminName: adminName,
                adminEmail: adminEmail,
                createdAt: new Date(),
              },
            },
            $set: {
              ticketStatus: updatedStatus || "in-progress",
              updatedAt: new Date(),
            },
          }
        );

        // Create transporter for sending emails
        const transporter = nodemailer.createTransport({
          host: "smtp.gmail.com",
          port: 587,
          secure: false,
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        });

        // Send email notification to the user
        const userEmailOptions = {
          from: smtpConfig.myEmail,
          to: userEmail,
          subject: `Update on Your Support Ticket: ${subject}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
              <h2 style="color: #2563eb;">Support Ticket Update</h2>
              <div style="background-color: #f0f7ff; padding: 12px; border-left: 4px solid #2563eb; margin-bottom: 20px;">
                <h3 style="margin-top: 0; color: #1e40af;">Subject: ${subject}</h3>
              </div>
              <p>Dear ${userName},</p>
              <p>We have an update on your support ticket.</p>
              
              <p><strong>Your Original Message:</strong></p>
              <div style="background-color: #f8fafc; padding: 15px; border-radius: 5px; margin: 10px 0; border: 1px solid #e5e7eb;">
                ${originalMessage}
              </div>
              
              <p><strong>Response from ${adminName}:</strong></p>
              <div style="background-color: #f0f9ff; padding: 15px; border-radius: 5px; margin: 10px 0; border: 1px solid #bae6fd;">
                ${responseMessage}
              </div>
              
              <p><strong>Ticket Status:</strong> ${
                updatedStatus || "In Progress"
              }</p>
              <p><strong>Updated At:</strong> ${new Date().toLocaleString()}</p>
             
              <p style="margin-top: 20px; font-size: 14px; color: #6b7280;">If you need further assistance, you can reply to this ticket from your dashboard.</p>
            </div>
          `,
        };

        // Send notification copy to admin team
        const adminEmailOptions = {
          from: process.env.MY_EMAIL,
          to: process.env.SUPPORT_EMAIL,
          subject: `[COPY] Response to Support Ticket: ${subject}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
              <h2 style="color: #2563eb;">Support Ticket Response Copy</h2>
              <div style="background-color: #f0f7ff; padding: 12px; border-left: 4px solid #2563eb; margin-bottom: 20px;">
                <h3 style="margin-top: 0; color: #1e40af;">Subject: ${subject}</h3>
              </div>
              <p><strong>Admin:</strong>  (${adminEmail})</p>
              <p><strong>User:</strong> (${userEmail})</p>
              
              <p><strong>Original User Message:</strong></p>
              <div style="background-color: #f8fafc; padding: 15px; border-radius: 5px; margin: 10px 0; border: 1px solid #e5e7eb;">
                ${originalMessage}
              </div>
              
              <p><strong>Admin Response:</strong></p>
              <div style="background-color: #f0f9ff; padding: 15px; border-radius: 5px; margin: 10px 0; border: 1px solid #bae6fd;">
                ${responseMessage}
              </div>
              
              <p><strong>Ticket Status:</strong> ${
                updatedStatus || "In Progress"
              }</p>
              <p><strong>Updated At:</strong> ${new Date().toLocaleString()}</p>
             
            </div>
          `,
        };

        // Send the emails
        await transporter.sendMail(userEmailOptions);
        await transporter.sendMail(adminEmailOptions);

        res.status(200).send({
          success: true,
          message: "Response added to ticket and notifications sent",
          result: updateResult,
        });
      } catch (error) {
        console.error("Error responding to support ticket:", error);
        res.status(500).send({
          success: false,
          message: "Failed to respond to support ticket",
          error: error.message,
        });
      }
    });
    // Second endpoint - Admin responding to a support ticket
    app.post("/admin-support-response", async (req, res) => {
      try {
        const {
          ticketId,
          responseMessage,
          adminName,
          adminEmail,
          userEmail,
          userName,
          subject,
          updatedStatus,
        } = req.body;

        // Update the ticket in the database
        const updateResult = await supportMessageCollections.updateOne(
          { _id: new ObjectId(ticketId) },
          {
            $push: {
              responses: {
                message: responseMessage,
                adminName: adminName,
                adminEmail: adminEmail,
                createdAt: new Date(),
              },
            },
            $set: {
              ticketStatus: updatedStatus || "in-progress",
              updatedAt: new Date(),
            },
          }
        );

        // Create transporter for sending emails
        const transporter = nodemailer.createTransport({
          host: "smtp.gmail.com",
          port: 587,
          secure: false,
          auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS,
          },
        });

        // Send email notification to the user
        const userEmailOptions = {
          from: process.env.MY_EMAIL,
          to: userEmail,
          subject: `Update on Your Support Ticket: ${subject}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
              <h2 style="color: #2563eb;">Support Ticket Update</h2>
              <p>Dear ${userName},</p>
              <p>We have an update on your support ticket regarding "${subject}".</p>
              <p><strong>Response from ${adminName}:</strong></p>
              <div style="background-color: #f8fafc; padding: 15px; border-radius: 5px; margin: 10px 0;">
                ${responseMessage}
              </div>
              <p><strong>Ticket Status:</strong> ${
                updatedStatus || "In Progress"
              }</p>
              <p><strong>Updated At:</strong> ${new Date().toLocaleString()}</p>
             
              <p style="margin-top: 20px; font-size: 14px; color: #6b7280;">If you need further assistance, you can reply to this ticket from your dashboard.</p>
            </div>
          `,
        };

        // Send notification copy to admin team
        const adminEmailOptions = {
          from: process.env.MY_EMAIL,
          to: process.env.SUPPORT_EMAIL,
          subject: `[COPY] Response to Support Ticket: ${subject}`,
          html: `
            <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #e5e7eb; border-radius: 8px;">
              <h2 style="color: #2563eb;">Support Ticket Response Copy</h2>
              <p><strong>Admin:</strong> ${adminName} (${adminEmail})</p>
              <p><strong>User:</strong> ${userName} (${userEmail})</p>
              <p><strong>Subject:</strong> ${subject}</p>
              <p><strong>Response Message:</strong></p>
              <div style="background-color: #f8fafc; padding: 15px; border-radius: 5px; margin: 10px 0;">
                ${responseMessage}
              </div>
              <p><strong>Ticket Status:</strong> ${
                updatedStatus || "In Progress"
              }</p>
              <p><strong>Updated At:</strong> ${new Date().toLocaleString()}</p>
            </div>
          `,
        };

        // Send the emails
        await transporter.sendMail(userEmailOptions);
        await transporter.sendMail(adminEmailOptions);

        res.status(200).send({
          success: true,
          message: "Response added to ticket and notifications sent",
          result: updateResult,
        });
      } catch (error) {
        console.error("Error responding to support ticket:", error);
        res.status(500).send({
          success: false,
          message: "Failed to respond to support ticket",
          error: error.message,
        });
      }
    });

    app.get("/support-messages", async (req, res) => {
      const userEmail = req.query.userEmail;
      const query = {};
      if (userEmail) {
        query.ticketUserEmail = userEmail;
      }
      const cursor = supportMessageCollections.find(query);
      const ticket = await cursor.toArray();
      res.send(ticket);
    });

    app.get("/support-message/:id", async (req, res) => {
      const id = req.params.id;
      const query = { _id: new ObjectId(id) };
      const order = await supportMessageCollections.findOne(query);
      res.send(order);
    });

    app.put("/support-message-status/:id", async (req, res) => {
      try {
        const id = req.params.id;
        const updateData = req.body;
        const filter = { _id: new ObjectId(id) };
        const options = { upsert: false };

        const currentTicket = await supportMessageCollections.findOne(filter);
        if (!currentTicket) {
          return res.status(404).send({ message: "Ticket not found" });
        }

        const updatedDoc = {
          $set: {
            ticketStatus: updateData.ticketStatus,
            adminMessage: updateData.adminMessage,
            userMessage: updateData.userMessage,
          },
        };

        const result = await supportMessageCollections.updateOne(
          filter,
          updatedDoc,
          options
        );

        // ==== Notify user if admin replied ====
        const oldAdminCount = (currentTicket.adminMessage || []).length;
        const newAdminCount = (updateData.adminMessage || []).length;

        if (newAdminCount > oldAdminCount) {
          const newAdminMsg =
            updateData.adminMessage[updateData.adminMessage.length - 1];

          await sendTicketResponseEmail(
            currentTicket.ticketUserEmail,
            currentTicket.subject,
            newAdminMsg.message,
            id,
            updateData.ticketStatus
          );
        }

        // ==== Notify admin if user replied ====
        const oldUserCount = (currentTicket.userMessage || []).length;
        const newUserCount = (updateData.userMessage || []).length;

        if (newUserCount > oldUserCount) {
          const newUserMsg =
            updateData.userMessage[updateData.userMessage.length - 1];

          await sendUserReplyToAdminEmail(
            process.env.SMTP_USER,
            currentTicket.subject,
            newUserMsg.message,
            id,
            updateData.ticketStatus,
            currentTicket.ticketUserEmail
          );
        }

        res.send({ message: "Ticket updated successfully", result });
      } catch (error) {
        console.error("Error updating ticket:", error);
        res.status(500).send({
          message: "Failed to update ticket",
          error: error.message,
        });
      }
    });

    async function sendTicketResponseEmail(
      userEmail,
      subject,
      messageContent,
      ticketId,
      status
    ) {
      try {
        const mailOptions = {
          from: process.env.SMTP_USER,
          to: userEmail,
          subject: `[${status.toUpperCase()}] Response to your support ticket: ${subject}`,
          html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2>Support Ticket Update</h2>
          <p><strong>Subject:</strong> ${subject}</p>
          <p><strong>Status:</strong> ${status}</p>
          <p><strong>Ticket ID:</strong> ${ticketId}</p>
          <div style="background-color: #f1f5f9; padding: 15px; border-left: 4px solid #2563eb; margin: 15px 0;">
            <p>${messageContent}</p>
          </div>
          <p>You can reply to this email or log in to continue the conversation.</p>
        </div>
      `,
        };

        const info = await transporter.sendMail(mailOptions);
        console.log("Admin reply sent to user:", info.messageId);
        return info;
      } catch (error) {
        console.error("Failed to send admin reply to user:", error);
        throw error;
      }
    }

    async function sendUserReplyToAdminEmail(
      adminEmail,
      subject,
      userMessage,
      ticketId,
      status,
      userEmail
    ) {
      try {
        const mailOptions = {
          from: process.env.SMTP_USER,
          to: adminEmail,
          subject: `[User Reply - ${status.toUpperCase()}] ${subject}`,
          html: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2>User replied to support ticket</h2>
          <p><strong>User Email:</strong> ${userEmail}</p>
          <p><strong>Ticket ID:</strong> ${ticketId}</p>
          <p><strong>Status:</strong> ${status}</p>
          <div style="background-color: #f1f5f9; padding: 15px; border-left: 4px solid #2563eb; margin: 15px 0;">
            <p>${userMessage}</p>
          </div>
          <p>Please check the admin panel to reply.</p>
        </div>
      `,
        };

        const info = await transporter.sendMail(mailOptions);
        console.log("User reply email sent to admin:", info.messageId);
        return info;
      } catch (error) {
        console.error("Failed to send user reply to admin:", error);
        throw error;
      }
    }

    // Add these endpoints inside your run() function after the existing endpoints

    // Deduct credit endpoint for thumbnail generation
    app.post("/api/deduct-credit", async (req, res) => {
      try {
        const { userEmail } = req.body;

        if (!userEmail) {
          return res.status(400).json({
            success: false,
            message: "User email is required",
          });
        }

        // Find the user
        const user = await usersCollection.findOne({ UserEmail: userEmail });

        if (!user) {
          return res.status(404).json({
            success: false,
            message: "User not found",
          });
        }

        // Check if user has enough credits
        if (user.currentBalance <= 0) {
          return res.status(400).json({
            success: false,
            message: "Insufficient credits",
          });
        }

        // Deduct one credit
        const result = await usersCollection.updateOne(
          { UserEmail: userEmail },
          { $inc: { currentBalance: -1 } }
        );

        if (result.modifiedCount > 0) {
          return res.json({
            success: true,
            message: "Credit deducted successfully",
            newBalance: user.currentBalance - 1,
          });
        } else {
          return res.status(500).json({
            success: false,
            message: "Failed to deduct credit",
          });
        }
      } catch (error) {
        console.error("Error deducting credit:", error);
        res.status(500).json({
          success: false,
          message: "Server error",
          error: error.message,
        });
      }
    });

    // Refund credit endpoint for thumbnail generation failure
    app.post("/api/refund-credit", async (req, res) => {
      try {
        const { userEmail } = req.body;

        if (!userEmail) {
          return res.status(400).json({
            success: false,
            message: "User email is required",
          });
        }

        // Find the user
        const user = await usersCollection.findOne({ UserEmail: userEmail });

        if (!user) {
          return res.status(404).json({
            success: false,
            message: "User not found",
          });
        }

        // Refund one credit
        const result = await usersCollection.updateOne(
          { UserEmail: userEmail },
          { $inc: { currentBalance: 1 } }
        );

        if (result.modifiedCount > 0) {
          return res.json({
            success: true,
            message: "Credit refunded successfully",
            newBalance: user.currentBalance + 1,
          });
        } else {
          return res.status(500).json({
            success: false,
            message: "Failed to refund credit",
          });
        }
      } catch (error) {
        console.error("Error refunding credit:", error);
        res.status(500).json({
          success: false,
          message: "Server error",
          error: error.message,
        });
      }
    });

    // Add endpoint to save thumbnail to user gallery
    app.post("/api/save-thumbnail", async (req, res) => {
      try {
        const { userEmail, thumbnail } = req.body;

        if (!userEmail || !thumbnail) {
          return res.status(400).json({
            success: false,
            message: "User email and thumbnail data are required",
          });
        }

        // Find the user
        const user = await usersCollection.findOne({ UserEmail: userEmail });

        if (!user) {
          return res.status(404).json({
            success: false,
            message: "User not found",
          });
        }

        // Create a thumbnails collection if it doesn't exist
        const thumbnailsCollection = client
          .db("marketPlaceDB")
          .collection("thumbnails");

        // Save the thumbnail with user reference
        const thumbnailData = {
          ...thumbnail,
          userEmail: userEmail,
          createdAt: new Date(),
        };

        const result = await thumbnailsCollection.insertOne(thumbnailData);

        res.status(201).json({
          success: true,
          message: "Thumbnail saved successfully",
          thumbnailId: result.insertedId,
        });
      } catch (error) {
        console.error("Error saving thumbnail:", error);
        res.status(500).json({
          success: false,
          message: "Failed to save thumbnail",
          error: error.message,
        });
      }
    });

    // Add endpoint to get user thumbnails
    app.get("/api/user-thumbnails", async (req, res) => {
      try {
        const { userEmail } = req.query;

        if (!userEmail) {
          return res.status(400).json({
            success: false,
            message: "User email is required",
          });
        }

        // Create a thumbnails collection if it doesn't exist
        const thumbnailsCollection = client
          .db("marketPlaceDB")
          .collection("thumbnails");

        // Get user's thumbnails sorted by creation date (newest first)
        const thumbnails = await thumbnailsCollection
          .find({ userEmail })
          .sort({ createdAt: -1 })
          .toArray();

        res.json({
          success: true,
          thumbnails: thumbnails,
        });
      } catch (error) {
        console.error("Error fetching user thumbnails:", error);
        res.status(500).json({
          success: false,
          message: "Failed to fetch thumbnails",
          error: error.message,
        });
      }
    });
  } finally {
  }
}

run().catch(console.dir);

app.get("/", (req, res) => {
  res.send(`
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Marketplace Server</title>
        <style>
            * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
                font-family: 'Arial', sans-serif;
            }

            body {
                background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
                min-height: 100vh;
                display: flex;
                justify-content: center;
                align-items: center;
            }

            .container {
                background: white;
                padding: 2rem;
                border-radius: 10px;
                box-shadow: 0 10px 20px rgba(0, 0, 0, 0.1);
                text-align: center;
                max-width: 90%;
                width: 500px;
            }

            .status-icon {
                width: 80px;
                height: 80px;
                background: #4CAF50;
                border-radius: 50%;
                margin: 0 auto 1.5rem;
                display: flex;
                justify-content: center;
                align-items: center;
            }

            .status-icon::after {
                content: "✓";
                color: white;
                font-size: 2.5rem;
            }

            h1 {
                color: #333;
                margin-bottom: 1rem;
                font-size: 2rem;
            }

            .status-message {
                color: #666;
                font-size: 1.2rem;
                margin-bottom: 1.5rem;
            }

            .server-info {
                background: #f8f9fa;
                padding: 1rem;
                border-radius: 5px;
                margin-top: 1.5rem;
            }

            .server-info p {
                color: #888;
                font-size: 0.9rem;
                margin: 0.5rem 0;
            }

            @keyframes pulse {
                0% { transform: scale(1); }
                50% { transform: scale(1.05); }
                100% { transform: scale(1); }
            }

            .status-icon {
                animation: pulse 2s infinite;
            }

            @media (max-width: 480px) {
                .container {
                    padding: 1.5rem;
                }

                h1 {
                    font-size: 1.5rem;
                }

                .status-message {
                    font-size: 1rem;
                }
            }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="status-icon"></div>
            <h1>Server</h1>
            <div class="status-message">
                Running Server
            </div>
            <div class="server-info">
                <p>Status: Active</p>
                <p>Last Updated: <span id="timestamp"></span></p>
            </div>
        </div>

        <script>
            function updateTimestamp() {
                const timestamp = new Date().toLocaleString();
                document.getElementById('timestamp').textContent = timestamp;
            }
            updateTimestamp();
            setInterval(updateTimestamp, 1000);
        </script>
    </body>
    </html>
  `);
});

app.listen(port, () => {
  console.log("Listing to Port", port);
});
