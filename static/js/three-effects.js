// ============================================
// 3D CAR ANIMATION - Three.js Effects
// Created by Aparajita De, B.Tech (AIML)
// ============================================

// Initialize Three.js scene
let scene, camera, renderer, carGroup, stars, particles;
let mouseX = 0, mouseY = 0;

// Initialize when page loads
document.addEventListener('DOMContentLoaded', function() {
    init3D();
    animate3D();
});

function init3D() {
    // Create scene
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0a0f);
    
    // Create camera
    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    camera.position.set(5, 2, 10);
    camera.lookAt(0, 0, 0);
    
    // Create renderer
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.getElementById('canvas-3d').appendChild(renderer.domElement);
    
    // Add lights
    const ambientLight = new THREE.AmbientLight(0x404060);
    scene.add(ambientLight);
    
    // Main directional light
    const directionalLight = new THREE.DirectionalLight(0xffffff, 1);
    directionalLight.position.set(5, 10, 7);
    directionalLight.castShadow = true;
    directionalLight.shadow.mapSize.width = 1024;
    directionalLight.shadow.mapSize.height = 1024;
    scene.add(directionalLight);
    
    // Colored lights for effect
    const light1 = new THREE.PointLight(0x00ffff, 1, 20);
    light1.position.set(3, 2, 4);
    scene.add(light1);
    
    const light2 = new THREE.PointLight(0xff00ff, 1, 20);
    light2.position.set(-3, 1, -4);
    scene.add(light2);
    
    const light3 = new THREE.PointLight(0xffff00, 0.5, 15);
    light3.position.set(2, 3, -2);
    scene.add(light3);
    
    // Add floating particles
    createParticles();
    
    // Add stars background
    createStars();
    
    // Create the floating car
    createFloatingCar();
    
    // Add rotating cubes
    createGrid();
    
    // Add light beams
    createLightBeams();
    
    // Mouse move effect
    document.addEventListener('mousemove', (event) => {
        mouseX = (event.clientX / window.innerWidth) * 2 - 1;
        mouseY = -(event.clientY / window.innerHeight) * 2 + 1;
    });
}

function createParticles() {
    const geometry = new THREE.BufferGeometry();
    const count = 3000;
    
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    
    for (let i = 0; i < count * 3; i += 3) {
        // Random positions in a sphere
        const radius = 20;
        const theta = Math.random() * Math.PI * 2;
        const phi = Math.acos(2 * Math.random() - 1);
        
        positions[i] = radius * Math.sin(phi) * Math.cos(theta);
        positions[i + 1] = radius * Math.sin(phi) * Math.sin(theta);
        positions[i + 2] = radius * Math.cos(phi);
        
        // Random colors (cyan to magenta)
        const color = new THREE.Color().lerpColors(
            new THREE.Color(0x00ffff),
            new THREE.Color(0xff00ff),
            Math.random()
        );
        
        colors[i] = color.r;
        colors[i + 1] = color.g;
        colors[i + 2] = color.b;
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    
    const material = new THREE.PointsMaterial({
        size: 0.15,
        vertexColors: true,
        transparent: true,
        blending: THREE.AdditiveBlending,
        map: createParticleTexture()
    });
    
    particles = new THREE.Points(geometry, material);
    scene.add(particles);
}

function createParticleTexture() {
    const canvas = document.createElement('canvas');
    canvas.width = 32;
    canvas.height = 32;
    const ctx = canvas.getContext('2d');
    
    ctx.fillStyle = 'white';
    ctx.beginPath();
    ctx.arc(16, 16, 8, 0, Math.PI * 2);
    ctx.fill();
    
    // Add glow
    ctx.shadowColor = 'cyan';
    ctx.shadowBlur = 10;
    
    return new THREE.CanvasTexture(canvas);
}

function createStars() {
    const geometry = new THREE.BufferGeometry();
    const count = 1000;
    
    const positions = new Float32Array(count * 3);
    
    for (let i = 0; i < count * 3; i += 3) {
        positions[i] = (Math.random() - 0.5) * 200;
        positions[i + 1] = (Math.random() - 0.5) * 200;
        positions[i + 2] = (Math.random() - 0.5) * 200;
    }
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    
    const material = new THREE.PointsMaterial({
        color: 0xffffff,
        size: 0.2,
        transparent: true,
        opacity: 0.8
    });
    
    stars = new THREE.Points(geometry, material);
    scene.add(stars);
}

function createFloatingCar() {
    carGroup = new THREE.Group();
    
    // Main car body - Sports car style
    const bodyGeo = new THREE.BoxGeometry(2.5, 0.6, 1.2);
    const bodyMat = new THREE.MeshPhongMaterial({
        color: 0x00ffff,
        emissive: 0x004444,
        shininess: 100,
        transparent: true,
        opacity: 0.9
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.5;
    body.castShadow = true;
    body.receiveShadow = true;
    carGroup.add(body);
    
    // Car cabin
    const cabinGeo = new THREE.BoxGeometry(1.2, 0.4, 1.0);
    const cabinMat = new THREE.MeshPhongMaterial({
        color: 0xff00ff,
        emissive: 0x440044,
        shininess: 100,
        transparent: true,
        opacity: 0.8
    });
    const cabin = new THREE.Mesh(cabinGeo, cabinMat);
    cabin.position.set(-0.3, 1.0, 0);
    cabin.castShadow = true;
    cabin.receiveShadow = true;
    carGroup.add(cabin);
    
    // Hood
    const hoodGeo = new THREE.BoxGeometry(0.8, 0.3, 1.0);
    const hoodMat = new THREE.MeshPhongMaterial({ color: 0x44aaff });
    const hood = new THREE.Mesh(hoodGeo, hoodMat);
    hood.position.set(0.9, 0.8, 0);
    hood.castShadow = true;
    carGroup.add(hood);
    
    // Trunk
    const trunkGeo = new THREE.BoxGeometry(0.6, 0.4, 1.0);
    const trunkMat = new THREE.MeshPhongMaterial({ color: 0xaa44ff });
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.set(-1.2, 0.8, 0);
    trunk.castShadow = true;
    carGroup.add(trunk);
    
    // Windows
    const windowGeo = new THREE.BoxGeometry(1.0, 0.2, 0.8);
    const windowMat = new THREE.MeshPhongMaterial({
        color: 0x88ccff,
        emissive: 0x112233,
        transparent: true,
        opacity: 0.4
    });
    const windows = new THREE.Mesh(windowGeo, windowMat);
    windows.position.set(-0.3, 1.2, 0);
    windows.castShadow = true;
    carGroup.add(windows);
    
    // Wheels
    const wheelGeo = new THREE.CylinderGeometry(0.35, 0.35, 0.3, 32);
    const wheelMat = new THREE.MeshPhongMaterial({
        color: 0x333333,
        emissive: 0x111111,
        shininess: 30
    });
    
    const wheelPositions = [
        [-0.8, 0.3, -0.7],
        [0.8, 0.3, -0.7],
        [-0.8, 0.3, 0.7],
        [0.8, 0.3, 0.7]
    ];
    
    wheelPositions.forEach(pos => {
        const wheel = new THREE.Mesh(wheelGeo, wheelMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(pos[0], pos[1], pos[2]);
        wheel.castShadow = true;
        wheel.receiveShadow = true;
        carGroup.add(wheel);
        
        // Wheel rim
        const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.31, 16);
        const rimMat = new THREE.MeshPhongMaterial({
            color: 0xcccccc,
            emissive: 0x222222
        });
        const rim = new THREE.Mesh(rimGeo, rimMat);
        rim.rotation.z = Math.PI / 2;
        rim.position.set(pos[0], pos[1], pos[2]);
        carGroup.add(rim);
    });
    
    // Headlights
    const lightGeo = new THREE.SphereGeometry(0.15, 16);
    const lightMat = new THREE.MeshPhongMaterial({
        color: 0xffffaa,
        emissive: 0x442200
    });
    
    const headlightPositions = [[1.3, 0.6, -0.4], [1.3, 0.6, 0.4]];
    headlightPositions.forEach(pos => {
        const light = new THREE.Mesh(lightGeo, lightMat);
        light.position.set(pos[0], pos[1], pos[2]);
        carGroup.add(light);
    });
    
    // Taillights
    const tailMat = new THREE.MeshPhongMaterial({
        color: 0xff3333,
        emissive: 0x330000
    });
    const tailPositions = [[-1.3, 0.6, -0.4], [-1.3, 0.6, 0.4]];
    tailPositions.forEach(pos => {
        const tail = new THREE.Mesh(lightGeo, tailMat);
        tail.position.set(pos[0], pos[1], pos[2]);
        carGroup.add(tail);
    });
    
    // Add glow effect around car
    const glowGeo = new THREE.SphereGeometry(1.8, 32, 32);
    const glowMat = new THREE.MeshBasicMaterial({
        color: 0x00ffff,
        transparent: true,
        opacity: 0.1,
        side: THREE.BackSide
    });
    const glow = new THREE.Mesh(glowGeo, glowMat);
    carGroup.add(glow);
    
    scene.add(carGroup);
}

function createGrid() {
    // Floor grid
    const gridHelper = new THREE.GridHelper(30, 20, 0x00ffff, 0xff00ff);
    gridHelper.position.y = -0.5;
    scene.add(gridHelper);
    
    // Add floating cubes
    for (let i = 0; i < 10; i++) {
        const size = Math.random() * 0.3 + 0.1;
        const cubeGeo = new THREE.BoxGeometry(size, size, size);
        const cubeMat = new THREE.MeshPhongMaterial({
            color: Math.random() * 0xffffff,
            emissive: 0x222222,
            transparent: true,
            opacity: 0.6
        });
        const cube = new THREE.Mesh(cubeGeo, cubeMat);
        
        const angle = (i / 10) * Math.PI * 2;
        const radius = 5;
        cube.position.set(
            Math.cos(angle) * radius,
            Math.sin(i * 2) * 2,
            Math.sin(angle) * radius
        );
        
        cube.castShadow = true;
        cube.receiveShadow = true;
        scene.add(cube);
    }
}

function createLightBeams() {
    // Create light beams coming from car
    const beamMaterial = new THREE.LineBasicMaterial({ color: 0x00ffff });
    
    for (let i = 0; i < 5; i++) {
        const points = [];
        points.push(new THREE.Vector3(1.5, 0.7, -0.3 + i * 0.15));
        points.push(new THREE.Vector3(5, 2 + Math.sin(i), -1 + i * 0.5));
        
        const beamGeometry = new THREE.BufferGeometry().setFromPoints(points);
        const beamLine = new THREE.Line(beamGeometry, beamMaterial);
        scene.add(beamLine);
    }
}

function animate3D() {
    requestAnimationFrame(animate3D);
    
    // Rotate car based on mouse position
    if (carGroup) {
        carGroup.rotation.y = mouseX * 0.5;
        carGroup.rotation.x = mouseY * 0.2;
        carGroup.position.y = 0.5 + Math.sin(Date.now() * 0.002) * 0.2;
    }
    
    // Rotate particles
    if (particles) {
        particles.rotation.y += 0.0005;
        particles.rotation.x += 0.0003;
    }
    
    // Rotate stars
    if (stars) {
        stars.rotation.y += 0.0002;
    }
    
    // Update camera position slightly for parallax
    camera.position.x += (mouseX * 2 - camera.position.x) * 0.02;
    camera.position.y += (mouseY * 2 + 2 - camera.position.y) * 0.02;
    camera.lookAt(0, 1, 0);
    
    renderer.render(scene, camera);
}

// Handle window resize
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});