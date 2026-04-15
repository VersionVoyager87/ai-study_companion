const fs = require('fs');
const path = require('path');

function removeBOM(filePath) {
    const content = fs.readFileSync(filePath);
    if (content[0] === 0xEF && content[1] === 0xBB && content[2] === 0xBF) {
        const newContent = content.slice(3);
        fs.writeFileSync(filePath, newContent);
        return true;
    }
    return false;
}

function walkDir(dir) {
    const files = fs.readdirSync(dir);
    files.forEach(file => {
        const filePath = path.join(dir, file);
        const stat = fs.statSync(filePath);
        if (stat.isDirectory() && file !== 'node_modules' && file !== '.git' && file !== 'build') {
            walkDir(filePath);
        } else if (file.endsWith('.js') || file.endsWith('.jsx')) {
            if (removeBOM(filePath)) {
                console.log('✅ Removed BOM:', filePath);
            }
        }
    });
}

walkDir('./src');
console.log('✅ BOM removal complete!');
