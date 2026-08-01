import * as THREE from 'three'
import GUI from 'lil-gui'
import gsap from 'gsap'

/**
 * Debug
 */
const gui = new GUI()

const parameters = {
    materialColor: '#ffeded',
    sunIntensity: 3,
    objectsDistance: 4,
    particleCount: 200,
    particleSize: 0.03,
}

/**
 * Base
 */
// Canvas
const canvas = document.querySelector('canvas.webgl')

// Scene
const scene = new THREE.Scene()

/**
 * Textures
 */
const textureLoader = new THREE.TextureLoader()

const toonGradientTexture = textureLoader.load('/textures/gradients/5.jpg')
toonGradientTexture.magFilter = THREE.NearestFilter

/**
 * Objects
 */
const material = new THREE.MeshToonMaterial({
    color: parameters.materialColor,
    gradientMap: toonGradientTexture,


})

// Meshes
const sectionMeshes = {
    mesh1: new THREE.Mesh(
        new THREE.TorusGeometry(0.8, 0.5, 16, 64),
        material,
    ),
    mesh2: new THREE.Mesh(
        new THREE.ConeGeometry(1, 2, 32),
        material,
    ),
    mesh3: new THREE.Mesh(
        new THREE.TorusKnotGeometry(0.8, 0.35, 100, 16),
        material,
    ),
}

for (let i = 0; i < Object.entries(sectionMeshes).length; i++) {
    sectionMeshes[`mesh${i + 1}`].position.y = -parameters.objectsDistance * i
    sectionMeshes[`mesh${i + 1}`].position.x = i % 2 == 0 ? 2 : -2

    scene.add(sectionMeshes[`mesh${i + 1}`])
}

/**
 * Particles
 */
// Geometry
let particleGeometry
let particles
let particleMaterial
const spawnParticles = () => {
    if (particles) {
        particleGeometry.dispose()
        particleMaterial.dispose()
        scene.remove(particles)
    }
    const positions = new Float32Array(parameters.particleCount * 3)
    for (let i = 0; i < parameters.particleCount; i++) {
        positions[i * 3 + 0] = (Math.random() - 0.5) * 10
        positions[i * 3 + 1] = parameters.objectsDistance * 0.4 - Math.random() * parameters.objectsDistance * Object.entries(sectionMeshes).length
        positions[i * 3 + 2] = (Math.random() - 0.5)  * 10
    }
    particleGeometry = new THREE.BufferGeometry()
    particleGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    
    // Material
    particleMaterial = new THREE.PointsMaterial({
        color: parameters.materialColor,
        sizeAttenuation: true,
        size: parameters.particleSize,
    })
    
    // Points
    particles = new THREE.Points(particleGeometry, particleMaterial)
    scene.add(particles)
}
spawnParticles()

/**
 * Lights
 */
const sun = new THREE.DirectionalLight('#ffffff', parameters.sunIntensity)
sun.position.set(1, 1, 0)
scene.add(sun)

/**
 * Sizes
 */
const sizes = {
    width: window.innerWidth,
    height: window.innerHeight
}

window.addEventListener('resize', () =>
{
    // Update sizes
    sizes.width = window.innerWidth
    sizes.height = window.innerHeight

    // Update camera
    camera.aspect = sizes.width / sizes.height
    camera.updateProjectionMatrix()

    // Update renderer
    renderer.setSize(sizes.width, sizes.height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
})

/**
 * Camera
 */
// Group
const cameraGroup = new THREE.Group()
scene.add(cameraGroup)

// Base camera
const camera = new THREE.PerspectiveCamera(35, sizes.width / sizes.height, 0.1, 100)
camera.position.z = 6
cameraGroup.add(camera)

/**
 * Renderer
 */
const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    alpha: true,
})
renderer.setSize(sizes.width, sizes.height)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))

gui
    .addColor(parameters, 'materialColor')
    .onChange(() => {
        material.color.set(parameters.materialColor)
        spawnParticles()
    })
gui
    .add(parameters, 'sunIntensity').min(0).max(5).step(0.1).name('Sun Intensity')
    .onChange((intensity) => {
        sun.intensity = intensity
    })
gui
    .add(parameters, 'objectsDistance').min(0).max(10).step(0.1).name('Vertical Objects Distance')
    .onChange(() => {
        mesh1.position.y = -parameters.objectsDistance * 0
        mesh2.position.y = -parameters.objectsDistance * 1
        mesh3.position.y = -parameters.objectsDistance * 2
    })
gui
    .add(parameters, 'particleCount').min(0).max(50000).step(100).name('Particle Count')
    .onChange(() => {
        spawnParticles()
    })
gui
    .add(parameters, 'particleSize').min(0).max(1).step(0.001).name('Particle Size')
    .onChange(() => {
        spawnParticles()
    })

/**
 * Scroll
 */
let scrollY = window.scrollY
let currentSection = 0

window.addEventListener('scroll', () => {
    scrollY = window.scrollY

    const newSection = Math.round(scrollY / sizes.height)
    if (newSection != currentSection) {
        console.log(newSection, currentSection)
        currentSection = newSection

        gsap.to(
            sectionMeshes[`mesh${currentSection + 1}`].rotation,
            {
                duration: 1.2,
                ease: 'power2.inOut',
                x: '+=6',
                y: '+=3',
                z: '+=1.5'
            }
        )
    }
})

/**
* Cursor
 */
const cursor = {
    x: 0,
    y: 0,
}
window.addEventListener('mousemove', (event) => {
    cursor.x = (event.clientX / sizes.width) - 0.5
    cursor.y = (event.clientY / sizes.height) - 0.5
})
    
/**
 * Animate
 */
const clock = new THREE.Clock()
let previousTime = 0

const tick = () =>
{
    const elapsedTime = clock.getElapsedTime()
    const deltaTime = elapsedTime - previousTime
    previousTime = elapsedTime

    // Animate camera
    camera.position.y = - (scrollY / sizes.height) * parameters.objectsDistance

    const parallaxX = cursor.x * 0.3
    const parallaxY = cursor.y * 0.3
    cameraGroup.position.x += (parallaxX - cameraGroup.position.x) * 0.1
    cameraGroup.position.y += (-parallaxY - cameraGroup.position.y) * 0.1

    // Animate meshes
    for (const mesh in sectionMeshes) {
        sectionMeshes[mesh].rotation.x += deltaTime * 0.15
        sectionMeshes[mesh].rotation.y += deltaTime * 0.12
    }

    // Render
    renderer.render(scene, camera)

    // Call tick again on the next frame
    window.requestAnimationFrame(tick)
}

tick()