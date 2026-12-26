# 🎯 QR Code Generator

<div align="center">

![QR Code Generator](https://img.shields.io/badge/QR%20Code-Generator-blue?style=for-the-badge&logo=qrcode&logoColor=white)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-039BE5?style=for-the-badge&logo=Firebase&logoColor=white)

**🌟 Modern • ⚡ Lightning Fast • 🎨 Beautiful**

_Create stunning QR codes with advanced customization options. Professional-grade tools for all your QR code needs._

[🚀 **Live Demo**](https://qr-code-generator-dun-nu.vercel.app) | [📱 **Try Now**](https://qr-code-generator-dun-nu.vercel.app) | [⭐ **Star on GitHub**](https://github.com/ChamathDilshanC/QR-Code-Generator)

</div>
<div align="center">
<img width="300" height="300" alt="image" src="https://github.com/user-attachments/assets/efc08cc3-da8d-4995-9429-1a73ee0e6cdd" />
</div>

## 📸 Screenshots

### 🏠 Home

A short introduction with sample codes and one button that opens the generator.

![Home page with sample QR codes](docs/screenshots/home.png)

### 🎨 Create a QR code

Type a link or text on the left, pick a template or your own colors in the middle, and watch the preview update on the right. Download the code as PNG or SVG, copy it, or share it.

![Generator page with form, templates and live preview](docs/screenshots/create.png)

### 🌸 3D animations

**Generate QR** builds a tree, heart or globe from the blocks of your code, then drops them into place. Tap the finished code to see the shape again.

| Blossom tree | Heart | Globe |
| :---: | :---: | :---: |
| ![Blossom tree made of blocks](docs/screenshots/animation-tree.png) | ![Heart made of blocks](docs/screenshots/animation-heart.png) | ![Globe made of blocks](docs/screenshots/animation-globe.png) |

### 📱 Social profiles

Choose a platform and enter a username. The code uses the platform's color and has its logo in the middle.

![Social QR code for an Instagram profile](docs/screenshots/social.png)

### 📶 WiFi

Enter the network name and password. Guests scan the code to join without typing anything.

![WiFi QR code form](docs/screenshots/wifi.png)

### 📊 Bulk

Add rows by hand or import a CSV file, then download the codes one by one or all together.

![Bulk list with two generated QR codes](docs/screenshots/bulk.png)

### 🔗 Share

Send the image, or a link by WhatsApp, Telegram, X or email. WiFi codes are shared only as an image, so passwords stay out of links.

![Share options](docs/screenshots/share-dialog.png)

The link opens a page that shows the code, what it contains and a download button.

![Page that opens from a shared link](docs/screenshots/share-page.png)

### 📲 On a phone

| Home | Create | Preview |
| :---: | :---: | :---: |
| ![Home page on a phone](docs/screenshots/mobile-home.png) | ![Generator on a phone](docs/screenshots/mobile-create.png) | ![Preview on a phone](docs/screenshots/mobile-preview.png) |

## ✨ Features

### 🎯 **Basic QR Code Generation**

- **📝 Text & URLs** - Convert any text or website URL into QR codes
- **🎨 Custom Colors** - Choose foreground and background colors with live preview
- **🌸 3D Animations** - A tree, heart or globe whose blocks fall into place as your QR code
- **🔗 Sharing** - Send the image, or a link through WhatsApp, Telegram, X or email
- **🧩 Styles** - Templates, gradients, and matrix and corner shapes
- **📏 Size Control** - 300px, 600px or 1000px
- **🛡️ Error Correction** - Multiple levels (Low, Medium, Quartile, High)
- **💾 High-Quality Export** - Download as PNG or SVG

### 📱 **Social Media QR Codes**

- **🔗 Instagram** - Direct links to profiles
- **🐦 Twitter/X** - Social media integration
- **💼 LinkedIn** - Professional networking
- **📘 Facebook** - Social connections
- **▶️ YouTube** - Channel links
- **🐙 GitHub** - Developer profiles

### 📶 **WiFi QR Codes**

- **🔐 Secure Networks** - WPA/WPA2 encryption support
- **🌐 Open Networks** - Public WiFi sharing
- **👁️ Hidden Networks** - SSID visibility options
- **📱 One-Scan Connect** - Instant WiFi access

### 📊 **Bulk Generation**

- **📋 Batch Processing** - Generate multiple QR codes simultaneously
- **📄 CSV Import** - Upload data from spreadsheets
- **💾 Bulk Download** - Save every code with one click
- **⚡ Fast Processing** - Optimized for large datasets

## 🎨 Design Features

### 🖌️ **Modern UI/UX**

- **🤍 Clean Theme** - White surfaces with orange accents
- **📱 Responsive Design** - Perfect on all devices
- **⚡ Smooth Animations** - QR codes build up from the centre
- **🔔 Notifications** - Toasts for downloads, copies and errors

### 🎯 **Advanced Customization**

- **🎨 Color Presets** - Popular color combinations
- **📐 Ultra-Modern Interface** - Professional-grade controls
- **👆 Touch-Friendly** - Optimized for mobile interaction
- **🔄 Real-Time Preview** - Instant visual feedback

## 🚀 Getting Started

### 📋 Prerequisites

- Node.js 18+
- npm or yarn
- Firebase CLI (for deployment)

### ⚡ Quick Start

```bash
# Clone the repository
git clone https://github.com/ChamathDilshanC/QR-Code-Generator.git

# Navigate to project
cd QR-Code-Generator

# Install frontend dependencies
cd qr-frontend
npm install

# Start development server
npm run dev

# Install backend dependencies (separate terminal)
cd ../functions
npm install

# Start Firebase emulator
firebase emulators:start
```

### 🌐 Live Demo

Visit the live application: **[https://qr-code-generator-dun-nu.vercel.app](https://qr-code-generator-dun-nu.vercel.app)**

## 🛠️ Tech Stack

### **Frontend**

- **⚛️ React 18** - Modern UI library
- **📘 TypeScript** - Type-safe development
- **🎨 Tailwind CSS** - Utility-first styling
- **⚡ Vite** - Lightning-fast build tool
- **🎭 Lucide React** - Beautiful icons
- **🧩 suiss/ui** - Accessible UI components

### **Backend**

- **🔥 Firebase Functions** - Serverless backend
- **☁️ Firebase Hosting** - Fast global CDN
- **📊 Firebase Analytics** - Usage insights

### **Libraries**

- **📱 qrcode** - QR code generation
- **🔔 goey-toast** - Notifications
- **🧊 Three.js** - 3D QR code animations
- **🧭 React Router** - Home, create and share pages
- **🎯 React Hooks** - State management
- **🌈 CSS Animations** - Smooth transitions

## 📁 Project Structure

```
QR-Code-Generator/
├── 📁 qr-frontend/          # React frontend application
│   ├── 📁 src/
│   │   ├── 📁 components/
│   │   │   ├── 📁 generator/  # Text, Social, WiFi and Bulk tools
│   │   │   └── 📁 ui/         # suiss/ui components
│   │   ├── 📁 pages/        # Home, create and share pages
│   │   ├── 📁 hooks/        # QR drawing and animation
│   │   ├── 📁 lib/          # QR rendering, CSV and toasts
│   │   ├── 📄 App.tsx       # Main application
│   │   └── 📄 index.css     # Theme and global styles
│   ├── 📄 package.json
│   └── 📄 vite.config.ts
├── 📁 functions/            # Firebase Cloud Functions
│   ├── 📁 src/
│   │   ├── 📄 index.ts      # API endpoints
│   │   └── 📄 qrService.ts  # QR generation service
│   └── 📄 package.json
├── 📄 firebase.json         # Firebase configuration
└── 📄 README.md            # This file
```

## 🎯 Usage Examples

### **Basic QR Code**

```typescript
// Generate QR code for URL
const qrData = "https://github.com/ChamathDilshanC";
const options = {
  color: "#2563eb",
  backgroundColor: "#ffffff",
  size: 300,
  errorCorrectionLevel: "M",
};
```

### **WiFi QR Code**

```typescript
// WiFi network configuration
const wifiConfig = {
  ssid: "MyNetwork",
  password: "SecurePassword123",
  security: "WPA",
  hidden: false,
};
```

## 🎨 Customization

### **Color Themes**

- 🔵 **Professional Blue** - `#2563eb`
- 🟣 **Modern Purple** - `#7c3aed`
- 🟢 **Fresh Green** - `#059669`
- 🔴 **Bold Red** - `#dc2626`

### **Size Options**

- 📱 **Screen** - 300px
- 💻 **General use** - 600px
- 🖨️ **Print** - 1000px or SVG

## 🚀 Deployment

### **Frontend Deployment**

```bash
# Build the frontend
cd qr-frontend
npm run build

# Deploy to Firebase Hosting
firebase deploy --only hosting
```

### **Backend Deployment**

```bash
# Deploy Cloud Functions
firebase deploy --only functions
```

## 📱 Browser Support

| Browser          | Version |
| ---------------- | ------- |
| 🌐 Chrome        | 90+     |
| 🦊 Firefox       | 88+     |
| 🧭 Safari        | 14+     |
| 📱 Mobile Safari | iOS 14+ |
| 📱 Chrome Mobile | 90+     |

## 🤝 Contributing

We welcome contributions! Please see our [Contributing Guidelines](CONTRIBUTING.md) for details.

### **Development Workflow**

1. 🍴 Fork the repository
2. 🌿 Create a feature branch
3. 💻 Make your changes
4. ✅ Run tests
5. 📤 Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👨‍💻 Author

**Chamath Dilshan**

- 🌐 Website: [Your Website](https://your-website.com)
- 📧 Email: [your.email@example.com](mailto:your.email@example.com)
- 🐙 GitHub: [@ChamathDilshanC](https://github.com/ChamathDilshanC)
- 💼 LinkedIn: [Your LinkedIn](https://linkedin.com/in/yourprofile)

## 🙏 Acknowledgments

- **QRCode.js** - Excellent QR code generation library
- **React Team** - Amazing framework
- **Tailwind CSS** - Beautiful utility-first CSS
- **Firebase** - Reliable hosting and backend services
- **Lucide** - Beautiful icon set

---

<div align="center">

**⭐ Star this repository if you found it helpful!**

![Visitors](https://visitor-badge.laobi.icu/badge?page_id=ChamathDilshanC.QR-Code-Generator)
![GitHub stars](https://img.shields.io/github/stars/ChamathDilshanC/QR-Code-Generator?style=social)
![GitHub forks](https://img.shields.io/github/forks/ChamathDilshanC/QR-Code-Generator?style=social)

_Made with ❤️ by [Chamath Dilshan](https://github.com/ChamathDilshanC)_

</div>
