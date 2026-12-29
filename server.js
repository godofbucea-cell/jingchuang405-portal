// ====================================
// server.js 优化版 - 提升安全性和代码质量
// ====================================

const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const bodyParser = require("body-parser");
const cors = require("cors");
const bcrypt = require("bcrypt");
const session = require("express-session");

// ========== 环境变量（可选：从项目根目录 .env 读取，不覆盖已有环境变量） ==========
(function loadDotEnv() {
    const envPath = path.join(__dirname, ".env");
    if (!fs.existsSync(envPath)) return;
    for (const line of fs.readFileSync(envPath, "utf-8").split(/\r?\n/)) {
        if (line.trim().startsWith("#")) continue;
        const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*?)\s*$/);
        if (!m) continue;
        let v = m[2];
        if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) v = v.slice(1, -1);
        if (process.env[m[1]] === undefined) process.env[m[1]] = v;
    }
})();

// Session 密钥必须通过环境变量提供；缺失或过短时拒绝启动（不再使用硬编码默认值）
const SESSION_SECRET = process.env.SESSION_SECRET;
if (!SESSION_SECRET || SESSION_SECRET.length < 32) {
    console.error("❌ 未设置 SESSION_SECRET（或长度不足 32 个字符），服务器拒绝启动。");
    console.error("   请复制 .env.example 为 .env 并填写随机密钥，例如：");
    console.error("   node -e \"console.log(require('crypto').randomBytes(48).toString('hex'))\"");
    process.exit(1);
}

// 创建Express应用
const app = express();
app.set('trust proxy', 1); // IIS 反向代理后识别真实客户端 IP
const PORT = Number(process.env.PORT || 3000);

// 配置CORS，指定允许的来源（更安全）
app.use(cors({
    origin: ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:5173'],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
    credentials: true
}));

// ========== 上传设置 ==========
const uploadDir = path.join(__dirname, "public", "uploads");
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

// 允许的文件类型
const allowedMimeTypes = [
    'image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp',
    'video/mp4', 'video/webm', 'video/ogg', 'video/quicktime'
];
const maxFileSize = 50 * 1024 * 1024; // 50MB（支持视频）

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadDir),
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        cb(null, Date.now() + ext);
    },
});

// 文件过滤器
const fileFilter = (req, file, cb) => {
    if (allowedMimeTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        req.fileValidationError = '不支持的文件类型。仅支持: JPG, PNG, GIF, WEBP';
        cb(new Error(req.fileValidationError), false);
    }
};

// Multer错误处理中间件
const handleMulterError = (err, req, res, next) => {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ success: false, message: '文件大小不能超过5MB' });
        }
        if (err.code === 'LIMIT_FILE_COUNT') {
            return res.status(400).json({ success: false, message: '一次只能上传一个文件' });
        }
        return res.status(400).json({ success: false, message: `文件上传错误: ${err.message}` });
    }
    if (err && err.message) {
        return res.status(400).json({ success: false, message: err.message });
    }
    next(err);
};

const upload = multer({ 
    storage,
    fileFilter,
    limits: {
        fileSize: maxFileSize,
        files: 1 // 每次只允许上传一个文件
    }
});

// ========== Session配置 ==========
app.use(session({
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production', // 生产环境使用HTTPS
        httpOnly: true, // 防止XSS攻击
        maxAge: 24 * 60 * 60 * 1000 // 24小时
    }
}));

// ========== 中间件 ==========
// 注意：bodyParser必须在路由之前注册，但对于multipart/form-data（文件上传），multer会处理
app.use(bodyParser.json({ limit: '10mb' })); // 增加限制以支持富文本内容
app.use(bodyParser.urlencoded({ extended: true, limit: '10mb' }));
// 注意：静态文件中间件已移到API路由之后，避免拦截API请求

// ========== 日志中间件 ==========
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    // 如果是API请求，记录详细信息
    if (req.url.startsWith('/api/')) {
        console.log('API请求:', {
            method: req.method,
            url: req.url,
            path: req.path,
            originalUrl: req.originalUrl
        });
    }
    next();
});

// ========== 统一错误处理中间件 ==========
const errorHandler = (err, req, res, next) => {
    console.error('服务器错误:', err);
    res.status(500).json({
        success: false,
        error: '服务器内部错误',
        message: process.env.NODE_ENV === 'production' ? '操作失败，请稍后重试' : err.message
    });
};

// 注册错误处理中间件（需要放在所有路由后面）

// ========== 数据库 ==========
const dataDir = global.jcDemoDir || path.join(__dirname, "data");
if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir);

const dbPath = path.join(dataDir, "database.json");
if (!fs.existsSync(dbPath)) {
    fs.writeFileSync(
        dbPath,
        JSON.stringify(
            {
                admins: [],
                competitions: [],
                members: [],
            },
            null,
            2
        )
    );
}

// ========== 数据库工具函数 ==========
function readDB() {
    try {
        // 添加文件存在检查
        if (!fs.existsSync(dbPath)) {
            console.warn("⚠️  数据库文件不存在，创建默认数据库");
            createDefaultDatabase();
        }
        const data = fs.readFileSync(dbPath, "utf-8");
        const parsed = JSON.parse(data);
        
        // 数据结构验证
        validateDatabaseStructure(parsed);
        return parsed;
    } catch (err) {
        console.error("❌ 数据库读取失败：", err);
        // 返回安全的默认数据结构
        return {
            admins: [],
            competitions: [],
            members: [],
            awards: [],
            news: [],
            softwareCopyrights: [],
            patents: [],
            messages: [],
            countdowns: []
        };
    }
}

function writeDB(data) {
    try {
        // 确保写入前目录存在
        if (!fs.existsSync(dataDir)) {
            fs.mkdirSync(dataDir, { recursive: true });
        }
        fs.writeFileSync(dbPath, JSON.stringify(data, null, 2));
        return true;
    } catch (err) {
        console.error("❌ 数据库写入失败：", err);
        return false;
    }
}

// 创建默认数据库
function createDefaultDatabase() {
    const defaultData = {
        admins: [],
        competitions: [],
        members: [],
        awards: [],
        news: [],
        softwareCopyrights: [],
        patents: [],
        intellectualProperties: [],
        messages: [],
        countdowns: []
    };
    writeDB(defaultData);
}

// 验证数据库结构
function validateDatabaseStructure(db) {
    let modified = false;
    
    // 确保必要的字段存在
    if (!db.admins) { db.admins = []; modified = true; }
    if (!db.competitions) { db.competitions = []; modified = true; }
    if (!db.members) { db.members = []; modified = true; }
    if (!db.awards) { db.awards = []; modified = true; }
    if (!db.news) { db.news = []; modified = true; }
    if (!db.softwareCopyrights) { db.softwareCopyrights = []; modified = true; }
    if (!db.patents) { db.patents = []; modified = true; }
    if (!db.intellectualProperties) { db.intellectualProperties = []; modified = true; }
    if (!db.messages) { db.messages = []; modified = true; }
    if (!db.countdowns) { db.countdowns = []; modified = true; }
    
    // 确保竞赛有awards字段
    db.competitions.forEach(comp => {
        if (!Array.isArray(comp.awards)) {
            comp.awards = [];
            modified = true;
        }
    });
    
    // 如果修改了结构，保存到数据库
    if (modified) {
        console.log('📝 检测到数据库结构缺失，已自动修复并保存');
        writeDB(db);
    }
    
    // 迁移旧密码为加密密码（如果存在明文密码）
    db.admins.forEach(admin => {
        if (admin.password && !admin.password.startsWith('$2')) {
            // 如果密码不是bcrypt哈希（bcrypt哈希以$2开头），则加密它
            admin.password = bcrypt.hashSync(admin.password, 10);
        }
    });
}

// ========== 权限验证中间件 ==========
function requireAuth(req, res, next) {
    if (req.session && req.session.isAuthenticated) {
        next();
    } else {
        res.status(401).json({ success: false, message: "请先登录" });
    }
}

// ====================================
// 🔐 管理员登录
// ====================================
app.post("/api/login", async (req, res, next) => {
    try {
        const { username, password } = req.body;
        
        // 输入验证
        if (!username || !password || typeof username !== 'string' || typeof password !== 'string') {
            return res.status(400).json({ success: false, message: "请提供有效的用户名和密码" });
        }
        
        const db = readDB();
        const admin = db.admins.find((a) => a.username === username);
        
        if (!admin) {
            return res.status(401).json({ success: false, message: "用户名或密码错误" });
        }
        
        // 使用bcrypt验证密码
        let passwordMatch = false;
        if (admin.password.startsWith('$2')) {
            // 新密码（已加密）
            passwordMatch = await bcrypt.compare(password, admin.password);
        } else {
            // 旧密码（明文），兼容旧数据
            passwordMatch = admin.password === password;
            // 如果匹配，更新为加密密码
            if (passwordMatch) {
                admin.password = await bcrypt.hash(password, 10);
                writeDB(db);
            }
        }

        if (passwordMatch) {
            // 设置session
            req.session.isAuthenticated = true;
            req.session.username = username;
            res.json({ success: true });
        } else {
            res.status(401).json({ success: false, message: "用户名或密码错误" });
        }
    } catch (err) {
        next(err);
    }
});

// 登出
app.post("/api/logout", (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({ success: false, message: "登出失败" });
        }
        res.json({ success: true });
    });
});

// 检查登录状态
app.get("/api/auth/check", (req, res) => {
    res.json({ 
        isAuthenticated: !!(req.session && req.session.isAuthenticated),
        username: req.session?.username || null
    });
});

// ========== 公开统计 & 健康检查（工程化可观测） ==========
function computePublicStats(db) {
    const members = Array.isArray(db.members) ? db.members.length : 0;
    const competitions = Array.isArray(db.competitions) ? db.competitions.length : 0;
    let awards = 0;
    (db.competitions || []).forEach((comp) => {
        if (Array.isArray(comp.awards)) awards += comp.awards.length;
    });
    if (Array.isArray(db.awards)) awards += db.awards.length;
    const news = Array.isArray(db.news) ? db.news.length : 0;
    const countdowns = Array.isArray(db.countdowns) ? db.countdowns.length : 0;
    const ips = Array.isArray(db.ips) ? db.ips.length : 0;
    return { members, competitions, awards, news, countdowns, ips };
}

app.get("/api/health", (req, res) => {
    res.json({
        status: "ok",
        service: "jingchuang405-portal",
        timestamp: new Date().toISOString(),
        uptime: Math.floor(process.uptime())
    });
});

app.get("/api/stats", (req, res, next) => {
    try {
        const db = readDB();
        res.json({
            success: true,
            data: computePublicStats(db),
            updatedAt: new Date().toISOString()
        });
    } catch (err) {
        next(err);
    }
});

// JSON 数据备份（便于同步到本地笔记本，无需数据库）
app.get("/api/database/backup", requireAuth, (req, res, next) => {
    try {
        const db = readDB();
        const filename = `database-backup-${new Date().toISOString().slice(0, 10)}.json`;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
        res.send(JSON.stringify(db, null, 2));
    } catch (err) {
        next(err);
    }
});

// ====================================
// 🏆 竞赛与奖项管理
// ====================================

// 获取所有竞赛
require('./agent').mount(app, PORT);
app.get("/api/competitions", (req, res, next) => {
    try {
        const db = readDB();
        // 确保返回的数据结构正确
        res.json(Array.isArray(db.competitions) ? db.competitions : []);
    } catch (err) {
        next(err);
    }
});

// 获取单个竞赛详细信息
app.get("/api/competitions/:id", (req, res, next) => {
    try {
        const { id } = req.params;
        const db = readDB();
        
        if (!Array.isArray(db.competitions)) {
            return res.status(404).json({ success: false, message: "竞赛不存在" });
        }
        
        const competition = db.competitions.find((c) => c.id === id);
        
        if (!competition) {
            return res.status(404).json({ success: false, message: "竞赛不存在" });
        }
        
        res.json(competition);
    } catch (err) {
        next(err);
    }
});

// 添加竞赛
app.post("/api/competitions", requireAuth, (req, res, next) => {
    try {
        const db = readDB();
        const { title } = req.body;

        // 输入验证
        if (!title || !title.trim()) {
            return res.status(400).json({ success: false, message: "竞赛名称不能为空" });
        }

        const newCompetition = {
            id: Date.now().toString(),
            title: title.trim(),
            awards: [],
        };
        
        // 数据结构安全检查
        if (!Array.isArray(db.competitions)) {
            db.competitions = [];
        }
        
        db.competitions.push(newCompetition);
        const success = writeDB(db);
        
        if (success) {
            res.status(201).json({ success: true, competition: newCompetition });
        } else {
            res.status(500).json({ success: false, message: "保存竞赛失败" });
        }
    } catch (err) {
        next(err);
    }
});

// 删除竞赛
app.delete("/api/competitions/:id", requireAuth, (req, res, next) => {
    try {
        const { id } = req.params;
        const db = readDB();
        
        // 数据结构安全检查
        if (!Array.isArray(db.competitions)) {
            return res.status(404).json({ success: false, message: "竞赛不存在" });
        }
        
        const exists = db.competitions.some((c) => c.id === id);
        if (!exists) return res.status(404).json({ success: false, message: "竞赛不存在" });

        db.competitions = db.competitions.filter((c) => c.id !== id);
        const success = writeDB(db);
        
        if (success) {
            res.json({ success: true });
        } else {
            res.status(500).json({ success: false, message: "删除竞赛失败" });
        }
    } catch (err) {
        next(err);
    }
});

// 获取某竞赛的奖项
app.get("/api/competitions/:id/awards", (req, res, next) => {
    try {
        const { id } = req.params;
        const db = readDB();
        
        // 数据结构安全检查
        if (!Array.isArray(db.competitions)) {
            return res.status(404).json({ success: false, message: "竞赛不存在" });
        }
        
        const comp = db.competitions.find((c) => c.id === id);
        if (!comp) return res.status(404).json({ success: false, message: "竞赛不存在" });
        res.json(Array.isArray(comp.awards) ? comp.awards : []);
    } catch (err) {
        next(err);
    }
});

// 获取单个奖项详细信息
app.get("/api/competitions/:cid/awards/:aid", (req, res, next) => {
    try {
        const { cid, aid } = req.params;
        
        // 输入验证
        if (!cid || !aid) {
            return res.status(400).json({ success: false, message: "竞赛ID和奖项ID不能为空" });
        }
        
        const db = readDB();
        
        // 数据结构安全检查
        if (!Array.isArray(db.competitions)) {
            return res.status(404).json({ success: false, message: "竞赛不存在" });
        }
        
        const competition = db.competitions.find(c => c.id === cid);
        
        if (!competition) {
            return res.status(404).json({ success: false, message: "竞赛不存在" });
        }
        
        // 数据结构安全检查
        if (!Array.isArray(competition.awards)) {
            return res.status(404).json({ success: false, message: "奖项不存在" });
        }
        
        const award = competition.awards.find(a => a.id === aid);
        
        if (award) {
            res.json(award);
        } else {
            res.status(404).json({ success: false, message: "奖项不存在" });
        }
    } catch (err) {
        next(err);
    }
});

// 添加奖项到某竞赛（支持图片）
// 使用 upload.fields 来明确处理所有字段，包括文本字段和文件
app.post("/api/competitions/:id/awards", requireAuth, upload.fields([{ name: 'image', maxCount: 1 }]), (req, res, next) => {
    // 处理文件上传错误
    if (req.fileValidationError) {
        return res.status(400).json({ success: false, message: req.fileValidationError });
    }
    
    try {
        const { id } = req.params;
        
        // 调试：详细输出请求信息
        console.log('📝 添加奖项 - 请求详情:', {
            method: req.method,
            url: req.url,
            contentType: req.get('content-type'),
            body: req.body,
            bodyKeys: Object.keys(req.body || {}),
            bodyValues: req.body ? Object.values(req.body) : [],
            hasFile: !!(req.files && req.files.image && req.files.image[0])
        });
        
        // 直接从 req.body 获取所有字段，multer 会自动解析 multipart/form-data 的文本字段
        const name = req.body && req.body.name !== undefined ? String(req.body.name).trim() : '';
        const level = req.body && req.body.level !== undefined ? String(req.body.level).trim() : '';
        const year = req.body && req.body.year !== undefined ? String(req.body.year).trim() : '';
        const track = req.body && req.body.track !== undefined ? String(req.body.track).trim() : '';
        const teamLeader = req.body && req.body.teamLeader !== undefined ? String(req.body.teamLeader).trim() : '';
        const members = req.body && req.body.members !== undefined ? String(req.body.members).trim() : '';
        
        // 输入验证
        if (!name || !level || !year) {
            return res.status(400).json({ success: false, message: "请填写获奖名称、年份和级别" });
        }
        
        const db = readDB();
        
        // 数据结构安全检查
        if (!Array.isArray(db.competitions)) {
            return res.status(404).json({ success: false, message: "竞赛不存在" });
        }
        
        const comp = db.competitions.find((c) => c.id === id);
        if (!comp) {
            // 清理上传的文件
            if (req.files && req.files.image && req.files.image[0]) {
                const filePath = path.join(__dirname, "public", "uploads", req.files.image[0].filename);
                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                }
            }
            return res.status(404).json({ success: false, message: "竞赛不存在" });
        }

        // 创建新奖项对象
        const newAward = {
            id: Date.now().toString(),
            name: String(name || ''),
            level: String(level || ''),
            year: String(year || ''),
            track: String(track || ''),
            teamLeader: String(teamLeader || ''),
            members: String(members || ''),
            imageUrl: (req.files && req.files.image && req.files.image[0]) ? `/uploads/${req.files.image[0].filename}` : null,
        };

        // 确保awards是数组
        if (!Array.isArray(comp.awards)) {
            comp.awards = [];
        }
        
        comp.awards.push(newAward);
        
        const success = writeDB(db);
        
        if (success) {
            res.status(201).json({ success: true, award: newAward });
        } else {
            // 清理上传的文件
            if (req.files && req.files.image && req.files.image[0]) {
                const filePath = path.join(__dirname, "public", "uploads", req.files.image[0].filename);
                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                }
            }
            res.status(500).json({ success: false, message: "保存奖项失败" });
        }
    } catch (err) {
        // 清理上传的文件
        if (req.files && req.files.image && req.files.image[0]) {
            const filePath = path.join(__dirname, "public", "uploads", req.files.image[0].filename);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        }
        next(err);
    }
});

// 删除某个奖项
app.delete("/api/competitions/:cid/awards/:aid", requireAuth, (req, res, next) => {
    try {
        const { cid, aid } = req.params;
        const db = readDB();
        
        // 数据结构安全检查
        if (!Array.isArray(db.competitions)) {
            return res.status(404).json({ success: false, message: "竞赛不存在" });
        }
        
        const comp = db.competitions.find((c) => c.id === cid);
        if (!comp) return res.status(404).json({ success: false, message: "竞赛不存在" });
        
        // 数据结构安全检查
        if (!Array.isArray(comp.awards)) {
            return res.status(404).json({ success: false, message: "奖项不存在" });
        }

        const before = comp.awards.length;
        comp.awards = comp.awards.filter((a) => a.id !== aid);

        if (before === comp.awards.length) {
            return res.status(404).json({ success: false, message: "奖项不存在" });
        }

        const success = writeDB(db);
        
        if (success) {
            res.json({ success: true });
        } else {
            res.status(500).json({ success: false, message: "删除奖项失败" });
        }
    } catch (err) {
        next(err);
    }
});

// 更新竞赛信息
app.put("/api/competitions/:id", requireAuth, (req, res, next) => {
    try {
        const { id } = req.params;
        const { title, description, website } = req.body;
        
        // 输入验证
        if (!title || !title.trim()) {
            return res.status(400).json({ success: false, message: "竞赛名称不能为空" });
        }
        
        // 验证URL格式（如果提供了）
        if (website && website.trim()) {
            try {
                const url = new URL(website.trim());
                if (url.protocol !== 'http:' && url.protocol !== 'https:') {
                    return res.status(400).json({ success: false, message: "网址格式不正确，需要以 http:// 或 https:// 开头" });
                }
            } catch (e) {
                return res.status(400).json({ success: false, message: "网址格式不正确" });
            }
        }
        
        const db = readDB();
        
        // 数据结构安全检查
        if (!Array.isArray(db.competitions)) {
            return res.status(404).json({ success: false, message: "竞赛不存在" });
        }
        
        const competition = db.competitions.find((c) => c.id === id);
        
        if (!competition) {
            return res.status(404).json({ success: false, message: "竞赛不存在" });
        }
        
        // 更新竞赛信息
        competition.title = title.trim();
        competition.description = description || '';
        competition.website = website && website.trim() ? website.trim() : '';
        
        console.log('更新竞赛信息:', {
            id: competition.id,
            title: competition.title,
            description: competition.description,
            website: competition.website
        });
        
        const success = writeDB(db);
        
        if (success) {
            res.json({ success: true, competition });
        } else {
            res.status(500).json({ success: false, message: "更新竞赛失败" });
        }
    } catch (err) {
        next(err);
    }
});

// 更新奖项信息
// 使用 upload.fields 来明确处理所有字段
app.put("/api/competitions/:cid/awards/:aid", requireAuth, upload.fields([{ name: 'image', maxCount: 1 }]), (req, res, next) => {
    try {
        const { cid, aid } = req.params;
        
        // 直接从 req.body 获取所有字段，明确检查每个字段
        const name = req.body && req.body.name !== undefined ? String(req.body.name).trim() : '';
        const level = req.body && req.body.level !== undefined ? String(req.body.level).trim() : '';
        const year = req.body && req.body.year !== undefined ? String(req.body.year).trim() : '';
        const track = req.body && req.body.track !== undefined ? String(req.body.track).trim() : '';
        const teamLeader = req.body && req.body.teamLeader !== undefined ? String(req.body.teamLeader).trim() : '';
        const members = req.body && req.body.members !== undefined ? String(req.body.members).trim() : '';
        
        // 输入验证
        if (!name || !level || !year) {
            return res.status(400).json({ success: false, message: "请填写获奖名称、年份和级别" });
        }
        
        const db = readDB();
        
        // 数据结构安全检查
        if (!Array.isArray(db.competitions)) {
            return res.status(404).json({ success: false, message: "竞赛不存在" });
        }
        
        const comp = db.competitions.find((c) => c.id === cid);
        if (!comp) {
            // 清理上传的文件
            if (req.files && req.files.image && req.files.image[0]) {
                const filePath = path.join(__dirname, "public", "uploads", req.files.image[0].filename);
                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                }
            }
            return res.status(404).json({ success: false, message: "竞赛不存在" });
        }
        
        // 数据结构安全检查
        if (!Array.isArray(comp.awards)) {
            return res.status(404).json({ success: false, message: "奖项不存在" });
        }
        
        const award = comp.awards.find((a) => a.id === aid);
        if (!award) {
            // 清理上传的文件
            if (req.files && req.files.image && req.files.image[0]) {
                const filePath = path.join(__dirname, "public", "uploads", req.files.image[0].filename);
                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                }
            }
            return res.status(404).json({ success: false, message: "奖项不存在" });
        }
        
        // 清理旧图片（如果上传了新图片）
        if (req.files && req.files.image && req.files.image[0]) {
            if (award.imageUrl) {
            const oldImagePath = path.join(__dirname, "public", award.imageUrl);
            if (fs.existsSync(oldImagePath)) {
                fs.unlinkSync(oldImagePath);
            }
            }
            award.imageUrl = `/uploads/${req.files.image[0].filename}`;
        }
        
        // 更新奖项信息
        award.name = String(name || '');
        award.level = String(level || '');
        award.year = String(year || '');
        award.track = String(track || '');
        award.teamLeader = String(teamLeader || '');
        award.members = String(members || '');
        
        const success = writeDB(db);
        
        if (success) {
            res.json({ success: true, award });
        } else {
            // 清理上传的文件
            if (req.file) {
                const filePath = path.join(__dirname, "public", "uploads", req.file.filename);
                if (fs.existsSync(filePath)) {
                    fs.unlinkSync(filePath);
                }
            }
            res.status(500).json({ success: false, message: "更新奖项失败" });
        }
    } catch (err) {
        // 清理上传的文件
        if (req.files && req.files.image && req.files.image[0]) {
            const filePath = path.join(__dirname, "public", "uploads", req.files.image[0].filename);
            if (fs.existsSync(filePath)) {
                fs.unlinkSync(filePath);
            }
        }
        next(err);
    }
});

// ====================================
// 👥 成员管理
// ====================================

// 获取成员列表
app.get("/api/members", (req, res) => {
    const db = readDB();
    res.json(db.members || []);
});

// 获取单个成员详情
app.get("/api/members/:id", (req, res) => {
    const db = readDB();
    const member = db.members.find((m) => m.id.toString() === req.params.id);
    if (!member) return res.status(404).json({ error: "成员不存在" });
    res.json(member);
});

// 添加成员
app.post("/api/members", requireAuth, upload.single("avatar"), (req, res, next) => {
    // 处理文件上传错误
    if (req.fileValidationError) {
        return res.status(400).json({ success: false, message: req.fileValidationError });
    }
    
    const db = readDB();
    const { name, role, category, class: memberClass, generation } = req.body;

    const newMember = {
        id: Date.now(),
        name: name?.trim() || "未命名",
        role: role?.trim() || "",
        category: category?.trim() || "",
        class: memberClass?.trim() || "",
        generation: generation ? Number(generation) : "",
        avatar: req.file ? `/uploads/${req.file.filename}` : null,
        resume: "",
        awards: [],
    };

    db.members.push(newMember);
    writeDB(db);
    res.json({ success: true, member: newMember });
});

// 更新成员
app.put("/api/members/:id", requireAuth, upload.single("avatar"), (req, res, next) => {
    // 处理文件上传错误
    if (req.fileValidationError) {
        return res.status(400).json({ success: false, message: req.fileValidationError });
    }
    
    const db = readDB();
    const { id } = req.params;
    const index = db.members.findIndex((m) => m.id.toString() === id);
    if (index === -1) return res.status(404).json({ error: "成员不存在" });

    const member = db.members[index];
    const { name, role, category, class: memberClass, generation, resume, awards } = req.body;

    if (name !== undefined) member.name = name;
    if (role !== undefined) member.role = role;
    if (category !== undefined) member.category = category;
    if (memberClass !== undefined) member.class = memberClass;
    if (generation !== undefined) member.generation = Number(generation);
    if (resume !== undefined) member.resume = resume;

    if (awards !== undefined) {
        try {
            member.awards = JSON.parse(awards);
        } catch {
            member.awards = [];
        }
    }

    if (req.file) {
        member.avatar = `/uploads/${req.file.filename}`;
    } else {
        const avatarFlag = req.body.avatar?.trim();
        if (["", "null", "remove"].includes(avatarFlag)) {
            member.avatar = null;
        }
    }

    db.members[index] = member;
    writeDB(db);
    res.json({ success: true, member });
});

// 删除成员
app.delete("/api/members/:id", requireAuth, (req, res, next) => {
    const db = readDB();
    const { id } = req.params;
    db.members = db.members.filter((m) => m.id.toString() !== id);
    writeDB(db);
    res.json({ success: true });
});

// ====================================
// 📰 新闻与动态管理
// ====================================

// 获取所有新闻
app.get("/api/news", (req, res, next) => {
    try {
        const db = readDB();
        // 按发布日期降序排序
        const news = (db.news || []).sort((a, b) => {
            const dateA = new Date(a.publishDate || 0);
            const dateB = new Date(b.publishDate || 0);
            return dateB - dateA;
        });
        res.json(news);
    } catch (err) {
        next(err);
    }
});

// 获取单个新闻详情
app.get("/api/news/:id", (req, res, next) => {
    try {
        const { id } = req.params;
        const db = readDB();
        const news = (db.news || []).find((n) => n.id === id);
        if (!news) {
            return res.status(404).json({ success: false, message: "新闻不存在" });
        }
        res.json(news);
    } catch (err) {
        next(err);
    }
});

// 测试路由（用于调试）
app.post("/api/news/test", (req, res) => {
    console.log("✅ 测试路由被调用");
    res.json({ success: true, message: "路由正常工作" });
});

// 添加新闻
app.post("/api/news", requireAuth, upload.single("image"), (req, res, next) => {
    try {
        console.log("📰 ========== 收到添加新闻请求 ==========");
        console.log("请求URL:", req.url);
        console.log("请求路径:", req.path);
        console.log("请求方法:", req.method);
        console.log("会话状态:", req.session ? (req.session.isAuthenticated ? '已认证' : '未认证') : '无会话');
        console.log("请求体字段:", Object.keys(req.body));
        console.log("请求体内容:", {
            title: req.body.title,
            contentLength: req.body.content ? req.body.content.length : 0,
            richContentLength: req.body.richContent ? req.body.richContent.length : 0,
            summary: req.body.summary,
            publishDate: req.body.publishDate,
            attachments: req.body.attachments
        });
        console.log("文件:", req.file ? { filename: req.file.filename, size: req.file.size } : '无文件');
        
        const db = readDB();
        const { title, content, publishDate, summary, richContent } = req.body;

        // 输入验证
        if (!title || !title.trim()) {
            console.log("❌ 验证失败: 标题为空");
            return res.status(400).json({ success: false, message: "新闻标题不能为空" });
        }
        
        // 验证内容：优先检查richContent，如果没有则检查content
        const hasRichContent = richContent && richContent.trim() && richContent.trim() !== '<p><br></p>' && richContent.trim() !== '<p></p>';
        const hasTextContent = content && content.trim();
        
        console.log("内容验证:", { hasRichContent, hasTextContent, richContentLength: richContent?.length, contentLength: content?.length });
        
        if (!hasRichContent && !hasTextContent) {
            console.log("❌ 验证失败: 内容为空");
            return res.status(400).json({ success: false, message: "新闻内容不能为空" });
        }
        
        // 处理内容：优先使用richContent，如果没有则使用content
        const finalRichContent = (richContent && richContent.trim() && richContent.trim() !== '<p><br></p>') 
            ? richContent.trim() 
            : (content ? `<p>${content.trim()}</p>` : '');
        const finalTextContent = content ? content.trim() : (richContent ? richContent.replace(/<[^>]*>/g, '').trim() : '');
        
        // 解析附件列表
        let attachments = [];
        if (req.body.attachments) {
            try {
                attachments = JSON.parse(req.body.attachments);
                console.log('✅ 附件列表解析成功:', attachments);
            } catch (e) {
                console.error('❌ 解析附件列表失败:', e);
                console.error('附件数据:', req.body.attachments);
            }
        } else {
            console.log('⚠️ 未收到附件数据');
        }
        
        const newNews = {
            id: Date.now().toString(),
            title: title.trim(),
            content: finalTextContent, // 保留纯文本内容用于搜索
            richContent: finalRichContent, // 富文本HTML内容
            summary: summary ? summary.trim() : (finalTextContent ? finalTextContent.substring(0, 120).replace(/\n/g, ' ') : ''),
            publishDate: publishDate || new Date().toISOString().split('T')[0],
            coverImageUrl: req.file ? `/uploads/${req.file.filename}` : null,
            imageUrl: req.file ? `/uploads/${req.file.filename}` : null, // 兼容旧字段
            attachments: attachments, // 附件列表
            createdAt: new Date().toISOString(),
            viewCount: 0
        };
        
        console.log('📝 准备保存的新闻数据:', {
            id: newNews.id,
            title: newNews.title,
            attachmentsCount: newNews.attachments.length,
            attachments: newNews.attachments
        });

        if (!Array.isArray(db.news)) {
            db.news = [];
        }

        db.news.push(newNews);
        console.log("准备保存新闻，数据库news数组长度:", db.news.length);
        
        const success = writeDB(db);
        console.log("数据库写入结果:", success);

        if (success) {
            console.log("✅ 新闻保存成功，ID:", newNews.id);
            res.status(201).json({ success: true, news: newNews });
        } else {
            console.log("❌ 数据库写入失败");
            res.status(500).json({ success: false, message: "保存新闻失败，请检查服务器日志" });
        }
    } catch (err) {
        console.error("❌ 添加新闻异常:", err);
        next(err);
    }
});

// 更新新闻
app.put("/api/news/:id", requireAuth, upload.single("image"), (req, res, next) => {
    try {
        const { id } = req.params;
        const { title, content, publishDate } = req.body;
        const db = readDB();

        if (!Array.isArray(db.news)) {
            return res.status(404).json({ success: false, message: "新闻不存在" });
        }

        const newsIndex = db.news.findIndex((n) => n.id === id);
        if (newsIndex === -1) {
            return res.status(404).json({ success: false, message: "新闻不存在" });
        }

        const news = db.news[newsIndex];

        // 输入验证
        if (title !== undefined && !title.trim()) {
            return res.status(400).json({ success: false, message: "新闻标题不能为空" });
        }
        
        const { summary, richContent } = req.body;
        
        // 验证内容：如果提供了content或richContent，至少需要一个有效
        if (content !== undefined || richContent !== undefined) {
            const hasRichContent = richContent && richContent.trim() && richContent.trim() !== '<p><br></p>';
            const hasTextContent = content && content.trim();
            
            if (!hasRichContent && !hasTextContent) {
                return res.status(400).json({ success: false, message: "新闻内容不能为空" });
            }
        }
        
        // 更新字段
        if (title !== undefined) news.title = title.trim();
        if (content !== undefined || richContent !== undefined) {
            // 优先使用richContent，如果没有则使用content
            const finalRichContent = (richContent && richContent.trim() && richContent.trim() !== '<p><br></p>') 
                ? richContent.trim() 
                : (content ? `<p>${content.trim()}</p>` : news.richContent || '');
            const finalTextContent = content ? content.trim() : (richContent ? richContent.replace(/<[^>]*>/g, '').trim() : news.content || '');
            
            news.content = finalTextContent;
            news.richContent = finalRichContent;
        }
        if (summary !== undefined) news.summary = summary ? summary.trim() : news.summary;
        if (publishDate !== undefined) news.publishDate = publishDate;
        
        // 更新附件列表
        if (req.body.attachments !== undefined) {
            try {
                news.attachments = JSON.parse(req.body.attachments);
            } catch (e) {
                console.error('解析附件列表失败:', e);
            }
        }
        
        if (req.file) {
            // 删除旧图片（如果存在）
            if (news.imageUrl) {
                const oldImagePath = path.join(__dirname, "public", news.imageUrl);
                if (fs.existsSync(oldImagePath)) {
                    fs.unlinkSync(oldImagePath);
                }
            }
            if (news.coverImageUrl) {
                const oldCoverPath = path.join(__dirname, "public", news.coverImageUrl);
                if (fs.existsSync(oldCoverPath) && oldCoverPath !== path.join(__dirname, "public", news.imageUrl)) {
                    fs.unlinkSync(oldCoverPath);
                }
            }
            news.imageUrl = `/uploads/${req.file.filename}`;
            news.coverImageUrl = `/uploads/${req.file.filename}`;
        }
        news.updatedAt = new Date().toISOString();

        const success = writeDB(db);

        if (success) {
            res.json({ success: true, news });
        } else {
            res.status(500).json({ success: false, message: "更新新闻失败" });
        }
    } catch (err) {
        next(err);
    }
});

// ====================================
// 📰 编辑器图片/视频上传（用于Quill编辑器）
// ====================================

// 编辑器图片/视频/附件上传
app.post("/api/editor/upload", requireAuth, (req, res, next) => {
    console.log('📎 收到编辑器文件上传请求');
    
    // 使用自定义文件大小限制（支持大文件附件）
    const uploadWithSizeLimit = multer({
        storage: multer.diskStorage({
            destination: (req, file, cb) => {
                console.log('文件保存目录:', uploadDir);
                cb(null, uploadDir);
            },
            filename: (req, file, cb) => {
                const ext = path.extname(file.originalname);
                const filename = Date.now() + ext;
                console.log('保存文件名:', filename, '原始文件名:', file.originalname);
                cb(null, filename);
            },
        }),
        fileFilter: (req, file, cb) => {
            // 编辑器上传允许所有文件类型（用于附件）
            console.log('文件类型检查:', file.mimetype, '文件名:', file.originalname);
            cb(null, true);
        },
        limits: {
            fileSize: 100 * 1024 * 1024 // 100MB（支持大文件附件）
        }
    }).single("file");
    
    uploadWithSizeLimit(req, res, (err) => {
        if (err) {
            console.error('文件上传错误:', err);
            if (err.code === 'LIMIT_FILE_SIZE') {
                return res.status(400).json({ success: false, message: "文件大小不能超过100MB" });
            }
            return res.status(400).json({ success: false, message: err.message || "文件上传失败" });
        }
        
        if (!req.file) {
            console.error('未收到文件');
            return res.status(400).json({ success: false, message: "未上传文件" });
        }
        
        console.log('文件上传成功:', {
            filename: req.file.filename,
            originalname: req.file.originalname,
            size: req.file.size,
            mimetype: req.file.mimetype
        });
        
        const fileUrl = `/uploads/${req.file.filename}`;
        res.json({ 
            success: true, 
            url: fileUrl,
            filename: req.file.filename,
            originalname: req.file.originalname,
            size: req.file.size
        });
    });
});

// ====================================
// 📜 知识产权管理（统一管理软著和专利）
// ====================================

// 获取所有知识产权列表
app.get("/api/ips", (req, res, next) => {
    console.log('🔍 GET /api/ips 路由被调用');
    try {
        const db = readDB();
        const ips = (db.intellectualProperties || []).sort((a, b) => {
            const dateA = new Date(a.date || 0);
            const dateB = new Date(b.date || 0);
            return dateB - dateA;
        });
        console.log('📝 返回知识产权列表，数量:', ips.length);
        res.json({ success: true, data: ips });
    } catch (err) {
        console.error('❌ 获取知识产权列表错误:', err);
        next(err);
    }
});

// 添加知识产权 (软著/专利)
app.post("/api/ips", requireAuth, upload.single('image'), (req, res, next) => {
    try {
        console.log('📝 收到添加知识产权请求');
        console.log('📝 req.body:', req.body);
        console.log('📝 req.file:', req.file ? { filename: req.file.filename, size: req.file.size } : '无文件');
        
        const db = readDB();
        const { type, name, number, authors, date, status, patentType } = req.body;
        
        if (!name || !name.trim()) {
            return res.status(400).json({ success: false, message: "名称不能为空" });
        }
        
        if (!type || (type !== 'copyright' && type !== 'patent')) {
            return res.status(400).json({ success: false, message: "类型必须是 copyright 或 patent" });
        }
        
        const newIP = {
            id: Date.now().toString(),
            type: type, // 'copyright' 或 'patent'
            name: name.trim(),
            number: number ? number.trim() : '',
            authors: authors ? authors.trim() : '',
            date: date || new Date().toISOString().split('T')[0],
            status: status || '已受理',
            patentType: patentType || '', // 仅专利有此项
            imageUrl: req.file ? `/uploads/${req.file.filename}` : null,
            createdAt: new Date().toISOString()
        };

        if (!Array.isArray(db.intellectualProperties)) {
            db.intellectualProperties = [];
        }
        
        db.intellectualProperties.push(newIP);
        const success = writeDB(db);

        if (success) {
            console.log('✅ 知识产权保存成功:', newIP.id);
            res.status(201).json({ success: true, data: newIP });
        } else {
            console.error('❌ 数据库写入失败');
            res.status(500).json({ success: false, message: "保存失败" });
        }
    } catch (err) {
        console.error('❌ 添加知识产权错误:', err);
        next(err);
    }
});

// 获取单个知识产权
app.get("/api/ips/:id", (req, res, next) => {
    try {
        const { id } = req.params;
        const db = readDB();
        
        if (!Array.isArray(db.intellectualProperties)) {
            return res.status(404).json({ success: false, message: "知识产权不存在" });
        }
        
        const ip = db.intellectualProperties.find((item) => item.id === id);
        if (!ip) {
            return res.status(404).json({ success: false, message: "知识产权不存在" });
        }
        
        res.json({ success: true, data: ip });
    } catch (err) {
        next(err);
    }
});

// 更新知识产权
app.put("/api/ips/:id", requireAuth, upload.single('image'), (req, res, next) => {
    try {
        const { id } = req.params;
        const { type, name, number, authors, date, status, patentType } = req.body;
        const db = readDB();

        if (!Array.isArray(db.intellectualProperties)) {
            return res.status(404).json({ success: false, message: "知识产权不存在" });
        }

        const ipIndex = db.intellectualProperties.findIndex((item) => item.id === id);
        if (ipIndex === -1) {
            return res.status(404).json({ success: false, message: "知识产权不存在" });
        }

        const ip = db.intellectualProperties[ipIndex];

        if (name !== undefined) {
            if (!name.trim()) {
                return res.status(400).json({ success: false, message: "名称不能为空" });
            }
            ip.name = name.trim();
        }
        if (type !== undefined) ip.type = type;
        if (number !== undefined) ip.number = number.trim();
        if (authors !== undefined) ip.authors = authors.trim();
        if (date !== undefined) ip.date = date;
        if (status !== undefined) ip.status = status;
        if (patentType !== undefined) ip.patentType = patentType;
        
        // 处理图片更新
        if (req.file) {
            // 删除旧图片
            if (ip.imageUrl) {
                const oldImagePath = path.join(__dirname, "public", ip.imageUrl);
                if (fs.existsSync(oldImagePath)) {
                    fs.unlinkSync(oldImagePath);
                }
            }
            ip.imageUrl = `/uploads/${req.file.filename}`;
        }
        
        ip.updatedAt = new Date().toISOString();

        const success = writeDB(db);

        if (success) {
            res.json({ success: true, data: ip });
        } else {
            res.status(500).json({ success: false, message: "更新失败" });
        }
    } catch (err) {
        next(err);
    }
});

// 删除知识产权
app.delete("/api/ips/:id", requireAuth, (req, res, next) => {
    try {
        const { id } = req.params;
        const db = readDB();

        if (!Array.isArray(db.intellectualProperties)) {
            return res.status(404).json({ success: false, message: "知识产权不存在" });
        }

        const ip = db.intellectualProperties.find((item) => item.id === id);
        if (ip && ip.imageUrl) {
            // 删除关联的图片文件
            const imagePath = path.join(__dirname, "public", ip.imageUrl);
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }

        db.intellectualProperties = db.intellectualProperties.filter((item) => item.id !== id);
        const success = writeDB(db);

        if (success) {
            res.json({ success: true });
        } else {
            res.status(500).json({ success: false, message: "删除失败" });
        }
    } catch (err) {
        next(err);
    }
});

// ====================================
// 💬 留言管理
// ====================================

// 提交留言（联系我们页面）
app.post("/api/contact", (req, res, next) => {
    try {
        const { name, email, message } = req.body;
        
        // 输入验证
        if (!name || !name.trim()) {
            return res.status(400).json({ success: false, message: "姓名不能为空" });
        }
        if (!email || !email.trim()) {
            return res.status(400).json({ success: false, message: "邮箱不能为空" });
        }
        if (!message || !message.trim()) {
            return res.status(400).json({ success: false, message: "留言内容不能为空" });
        }
        
        // 简单的邮箱格式验证
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email.trim())) {
            return res.status(400).json({ success: false, message: "邮箱格式不正确" });
        }
        
        const db = readDB();
        
        if (!Array.isArray(db.messages)) {
            db.messages = [];
        }
        
        const newMessage = {
            id: Date.now().toString(),
            name: name.trim(),
            email: email.trim(),
            message: message.trim(),
            createdAt: new Date().toISOString(),
            read: false // 标记是否已读
        };
        
        db.messages.push(newMessage);
        const success = writeDB(db);
        
        if (success) {
            res.status(201).json({ success: true, message: "留言提交成功" });
        } else {
            res.status(500).json({ success: false, message: "留言提交失败" });
        }
    } catch (err) {
        next(err);
    }
});

// 获取所有留言（管理员）
app.get("/api/messages", requireAuth, (req, res, next) => {
    try {
        const db = readDB();
        // 按创建时间降序排序
        const messages = (db.messages || []).sort((a, b) => {
            const dateA = new Date(a.createdAt || 0);
            const dateB = new Date(b.createdAt || 0);
            return dateB - dateA;
        });
        res.json({ success: true, data: messages });
    } catch (err) {
        next(err);
    }
});

// 标记留言为已读/未读
app.patch("/api/messages/:id/read", requireAuth, (req, res, next) => {
    try {
        const { id } = req.params;
        const { read } = req.body;
        
        const db = readDB();
        
        if (!Array.isArray(db.messages)) {
            return res.status(404).json({ success: false, message: "留言不存在" });
        }
        
        const message = db.messages.find((m) => m.id === id);
        if (!message) {
            return res.status(404).json({ success: false, message: "留言不存在" });
        }
        
        message.read = read === true || read === 'true';
        const success = writeDB(db);
        
        if (success) {
            res.json({ success: true, data: message });
        } else {
            res.status(500).json({ success: false, message: "更新失败" });
        }
    } catch (err) {
        next(err);
    }
});

// 删除留言
app.delete("/api/messages/:id", requireAuth, (req, res, next) => {
    try {
        const { id } = req.params;
        const db = readDB();
        
        if (!Array.isArray(db.messages)) {
            return res.status(404).json({ success: false, message: "留言不存在" });
        }
        
        const exists = db.messages.some((m) => m.id === id);
        if (!exists) {
            return res.status(404).json({ success: false, message: "留言不存在" });
        }
        
        db.messages = db.messages.filter((m) => m.id !== id);
        const success = writeDB(db);
        
        if (success) {
            res.json({ success: true });
        } else {
            res.status(500).json({ success: false, message: "删除失败" });
        }
    } catch (err) {
        next(err);
    }
});

// ====================================
// ⏰ 竞赛倒计时管理
// ====================================

// 获取所有倒计时
app.get("/api/countdowns", (req, res, next) => {
    try {
        const db = readDB();
        // 按目标日期升序排序，即将到来的排在前面
        const countdowns = (db.countdowns || []).sort((a, b) => {
            const dateA = new Date(a.targetDate || 0);
            const dateB = new Date(b.targetDate || 0);
            return dateA - dateB;
        });
        res.json({ success: true, data: countdowns });
    } catch (err) {
        next(err);
    }
});

// 添加倒计时
app.post("/api/countdowns", requireAuth, (req, res, next) => {
    try {
        const { title, targetDate, description } = req.body;
        
        // 输入验证
        if (!title || !title.trim()) {
            return res.status(400).json({ success: false, message: "竞赛名称不能为空" });
        }
        if (!targetDate) {
            return res.status(400).json({ success: false, message: "目标日期不能为空" });
        }
        
        // 验证日期格式
        const targetDateObj = new Date(targetDate);
        if (isNaN(targetDateObj.getTime())) {
            return res.status(400).json({ success: false, message: "日期格式不正确" });
        }
        
        const db = readDB();
        
        if (!Array.isArray(db.countdowns)) {
            db.countdowns = [];
        }
        
        const newCountdown = {
            id: Date.now().toString(),
            title: title.trim(),
            targetDate: targetDate,
            description: description ? description.trim() : '',
            createdAt: new Date().toISOString()
        };
        
        db.countdowns.push(newCountdown);
        const success = writeDB(db);
        
        if (success) {
            res.status(201).json({ success: true, data: newCountdown });
        } else {
            res.status(500).json({ success: false, message: "保存失败" });
        }
    } catch (err) {
        next(err);
    }
});

// 更新倒计时
app.put("/api/countdowns/:id", requireAuth, (req, res, next) => {
    try {
        const { id } = req.params;
        const { title, targetDate, description } = req.body;
        const db = readDB();
        
        if (!Array.isArray(db.countdowns)) {
            return res.status(404).json({ success: false, message: "倒计时不存在" });
        }
        
        const countdownIndex = db.countdowns.findIndex((c) => c.id === id);
        if (countdownIndex === -1) {
            return res.status(404).json({ success: false, message: "倒计时不存在" });
        }
        
        const countdown = db.countdowns[countdownIndex];
        
        if (title !== undefined) {
            if (!title.trim()) {
                return res.status(400).json({ success: false, message: "竞赛名称不能为空" });
            }
            countdown.title = title.trim();
        }
        if (targetDate !== undefined) {
            const targetDateObj = new Date(targetDate);
            if (isNaN(targetDateObj.getTime())) {
                return res.status(400).json({ success: false, message: "日期格式不正确" });
            }
            countdown.targetDate = targetDate;
        }
        if (description !== undefined) {
            countdown.description = description ? description.trim() : '';
        }
        
        countdown.updatedAt = new Date().toISOString();
        
        const success = writeDB(db);
        
        if (success) {
            res.json({ success: true, data: countdown });
        } else {
            res.status(500).json({ success: false, message: "更新失败" });
        }
    } catch (err) {
        next(err);
    }
});

// 删除倒计时
app.delete("/api/countdowns/:id", requireAuth, (req, res, next) => {
    try {
        const { id } = req.params;
        const db = readDB();
        
        if (!Array.isArray(db.countdowns)) {
            return res.status(404).json({ success: false, message: "倒计时不存在" });
        }
        
        const exists = db.countdowns.some((c) => c.id === id);
        if (!exists) {
            return res.status(404).json({ success: false, message: "倒计时不存在" });
        }
        
        db.countdowns = db.countdowns.filter((c) => c.id !== id);
        const success = writeDB(db);
        
        if (success) {
            res.json({ success: true });
        } else {
            res.status(500).json({ success: false, message: "删除失败" });
        }
    } catch (err) {
        next(err);
    }
});

// 删除新闻
app.delete("/api/news/:id", requireAuth, (req, res, next) => {
    try {
        const { id } = req.params;
        const db = readDB();

        if (!Array.isArray(db.news)) {
            return res.status(404).json({ success: false, message: "新闻不存在" });
        }

        const news = db.news.find((n) => n.id === id);
        if (!news) {
            return res.status(404).json({ success: false, message: "新闻不存在" });
        }

        // 删除关联的图片
        if (news.imageUrl) {
            const imagePath = path.join(__dirname, "public", news.imageUrl);
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }

        db.news = db.news.filter((n) => n.id !== id);
        const success = writeDB(db);

        if (success) {
            res.json({ success: true });
        } else {
            res.status(500).json({ success: false, message: "删除新闻失败" });
        }
    } catch (err) {
        next(err);
    }
});

// ====================================
// 🚀 启动服务器
// ====================================

const publicDir = path.join(__dirname, "public");
const reactAppDir = path.join(publicDir, "dist");

// 旧版 .html 书签兼容重定向（统一入口为 React SPA）
const legacyRedirects = {
    "/home.html": "/",
    "/about.html": "/about",
    "/members.html": "/members",
    "/projects.html": "/projects",
    "/awards.html": "/awards",
    "/tutorials.html": "/tutorials",
    "/news.html": "/news",
    "/contact.html": "/contact",
    "/admin-login.html": "/admin/login",
    "/admin.html": "/admin",
    "/app": "/",
    "/app/": "/",
};
Object.entries(legacyRedirects).forEach(([from, to]) => {
    app.get(from, (req, res) => res.redirect(301, to));
});
app.get(/^\/app(\/.*)?$/, (req, res) => {
    const rest = req.path.replace(/^\/app/, "") || "/";
    res.redirect(301, rest === "" ? "/" : rest);
});
app.get("/news-detail.html", (req, res) => {
    const id = req.query.id;
    res.redirect(301, id ? `/news/${id}` : "/news");
});

// 静态资源（样式、脚本、图片、上传文件、内容片段）
app.use("/css", express.static(path.join(publicDir, "css")));
app.use("/js", express.static(path.join(publicDir, "js")));
app.use("/img", express.static(path.join(publicDir, "img")));
app.use("/uploads", express.static(path.join(publicDir, "uploads")));
app.use("/fragments", express.static(path.join(publicDir, "fragments")));

// 旧版编辑页重定向到 React 管理端
["competition-edit.html", "edit-member.html", "ip-edit.html"].forEach((file) => {
    app.get(`/${file}`, (req, res) => {
        res.redirect(301, "/admin");
    });
});

// React 构建产物（显式挂载 /assets，避免部分环境下静态资源 404 导致白屏）
app.use("/assets", express.static(path.join(reactAppDir, "assets")));
app.use(express.static(reactAppDir));

// SPA 回退：其余 GET 请求交给 React Router
app.use((req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") return next();
    if (req.path.startsWith("/api")) return next();
    // 带扩展名的静态资源若未找到，返回 404，避免把 index.html 当 JS 执行导致白屏
    if (/\.[a-zA-Z0-9]+$/.test(req.path)) return next();
    const indexFile = path.join(reactAppDir, "index.html");
    if (!fs.existsSync(indexFile)) {
        return res.status(503).send("前端未构建，请在 home/client 目录运行 npm run build");
    }
    res.sendFile(indexFile, (err) => {
        if (err) next(err);
    });
});

// 最后注册错误处理中间件（包括multer错误）
app.use((err, req, res, next) => {
    // 处理multer错误
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ success: false, message: '文件大小不能超过5MB' });
        }
        if (err.code === 'LIMIT_FILE_COUNT') {
            return res.status(400).json({ success: false, message: '一次只能上传一个文件' });
        }
        return res.status(400).json({ success: false, message: `文件上传错误: ${err.message}` });
    }
    // 处理文件类型错误
    if (err && err.message && (err.message.includes('不支持的文件类型') || err.message.includes('file type'))) {
        return res.status(400).json({ success: false, message: err.message });
    }
    // 其他错误使用统一错误处理
    errorHandler(err, req, res, next);
});

// ========== 管理员账号初始化 ==========
// 数据库中没有任何管理员时，使用环境变量 ADMIN_USERNAME / ADMIN_PASSWORD 创建（bcrypt 哈希存储）。
// 未提供时拒绝启动，避免出现任何硬编码的默认账号。
(function ensureAdminAccount() {
    const db = readDB();
    if (Array.isArray(db.admins) && db.admins.length > 0) return;
    const username = (process.env.ADMIN_USERNAME || "").trim();
    const password = process.env.ADMIN_PASSWORD || "";
    if (!username || password.length < 8) {
        console.error("❌ 数据库中没有管理员账号，且未设置 ADMIN_USERNAME / ADMIN_PASSWORD（密码至少 8 位），服务器拒绝启动。");
        console.error("   请在 .env 中设置后重新启动。");
        process.exit(1);
    }
    db.admins = [{ username, password: bcrypt.hashSync(password, 10) }];
    writeDB(db);
    console.log("✅ 已根据环境变量创建管理员账号（密码以 bcrypt 哈希保存）");
})();

// 启动服务器
const server = app.listen(PORT, global.jcDemoDir ? "127.0.0.1" : undefined, () => {
    const indexFile = path.join(reactAppDir, "index.html");
    console.log(`✅ 服务器运行中：http://localhost:${PORT}`);
    console.log(`📁 React 入口：${reactAppDir}`);
    console.log(`🗄️  数据库文件：${dbPath}`);
    if (!fs.existsSync(indexFile)) {
        console.log(`\n⚠️  前端尚未构建！请先执行：`);
        console.log(`   cd client`);
        console.log(`   npm install`);
        console.log(`   npm run build`);
        console.log(`   或在 home 目录执行：npm run local`);
    } else {
        console.log(`\n🌐 浏览器访问：http://localhost:${PORT}/`);
        console.log(`🔐 管理后台：http://localhost:${PORT}/admin/login`);
        console.log(`   默认账号见 data/database.json 中 admins 字段`);
    }
    console.log(`\n📋 已注册的API路由:`);
    console.log(`   GET  /api/ips - 获取所有知识产权`);
    console.log(`   POST /api/ips - 添加知识产权`);
    console.log(`   GET  /api/ips/:id - 获取单个知识产权`);
    console.log(`   PUT  /api/ips/:id - 更新知识产权`);
    console.log(`   DELETE /api/ips/:id - 删除知识产权`);
    console.log(`   POST /api/news - 添加新闻`);
    console.log(`   GET  /api/news - 获取所有新闻`);
    console.log(`   GET  /api/news/:id - 获取新闻详情`);
    console.log(`   PUT  /api/news/:id - 更新新闻`);
    console.log(`   DELETE /api/news/:id - 删除新闻`);
    console.log(`\n⚠️  提示：窗口不要关，关了网站就停了。按 Ctrl+C 可停止服务。`);
});

server.on("error", (err) => {
    if (err.code === "EADDRINUSE") {
        console.error(`\n❌ 端口 ${PORT} 已被占用（可能已有 node 在运行）。`);
        console.error(`   请先关闭之前的 cmd 窗口，或在任务管理器里结束 node.exe，再重新 npm start。`);
    } else if (err.code === "EACCES") {
        console.error(`\n❌ 没有权限监听端口 ${PORT}，请换一个端口或管理员身份运行。`);
    } else {
        console.error(`\n❌ 服务器启动失败：`, err.message);
    }
    process.exit(1);
});
