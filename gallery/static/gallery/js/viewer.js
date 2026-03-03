import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function loadModel(containerId, modelUrl) {
    const container = document.getElementById(containerId);
    if (!container) return;

    // 1. Сцена
    const scene = new THREE.Scene();
    //scene.background = new THREE.Color(0xF5F5F5); // Светло-серый фон
    scene.background = null;

    // 2. Камера
    const camera = new THREE.PerspectiveCamera(
        45,
        container.clientWidth / container.clientHeight,
        0.1,
        100
    );

    // 3. Рендерер
    // outputColorSpace нужен для правильной цветопередачи (чтобы не было темно)
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    scene.background = null;

    container.innerHTML = '';
    //container.style.backgroundImage = 'none'; // <--- Исправлено: используем 'container'
    container.style.backgroundImage = 'none';
    container.style.backgroundColor = '#f0f0f0'; // Ставим серый фон вместо картинки

       // ДОБАВИТЬ ЭТУ СТРОКУ: Вешаем класс, чтобы отключить затемнение
    container.classList.add('model-loaded'); 
    container.appendChild(renderer.domElement);

    // 4. Контролы
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.minDistance = 0.5;
    controls.maxDistance = 20;

    // 5. Окружение (свет)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(
        new RoomEnvironment(renderer)
    ).texture;
    const loaderDiv = document.createElement('div');
    loaderDiv.className = 'loader-overlay';
    loaderDiv.innerHTML = `
        <div class="loader-text">Loading...</div>
        <div class="progress-bar">
            <div class="progress-fill"></div>
        </div>
    `;
    container.appendChild(loaderDiv);
    // Находим полоску, чтобы менять её ширину
    const progressFill = loaderDiv.querySelector('.progress-fill');

    // 6. Загрузка
    const loader = new GLTFLoader();
    loader.load(
        modelUrl,

        // A. ON LOAD (Успех)
        (gltf) => {
            const model = gltf.scene;
            fitCameraToObject(camera, model, controls);
            scene.add(model);

            // Скрываем лоадер
            loaderDiv.style.opacity = '0';
            setTimeout(() => {
                loaderDiv.remove(); // Удаляем из DOM через 0.3 сек
            }, 300);
        },

        // B. ON PROGRESS (Прогресс)
        (xhr) => {
            // xhr.total - общий вес файла в байтах
            // xhr.loaded - сколько скачалось
            if (xhr.total > 0) {
                const percent = (xhr.loaded / xhr.total) * 100;
                progressFill.style.width = percent + '%';
            }
        },

        // C. ON ERROR (Ошибка)
        (error) => {
            console.error('Ошибка загрузки:', error);
            loaderDiv.innerHTML = `
                <div class="error-msg">❌ Ошибка загрузки</div>
                <small>Попробуйте обновить страницу</small>
            `;
        }
    );

    // 7. Loop
    function animate() {
        requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
    }

    animate();

    // Resize
    window.addEventListener('resize', () => {
        camera.aspect = container.clientWidth / container.clientHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(container.clientWidth, container.clientHeight);
        
        // ДОБАВИТЬ ЭТУ СТРОКУ: Принудительная перерисовка после ресайза
        renderer.render(scene, camera); 
    });


    // Вспомогательная функция центровки (обновленная)
    function fitCameraToObject(camera, object, controls, offset = 1.25) {
        const box = new THREE.Box3().setFromObject(object);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        const maxDim = Math.max(size.x, size.y, size.z);

        // Сдвигаем модель в центр
        object.position.x = -center.x;
        object.position.y = -center.y;
        object.position.z = -center.z;

        // Ставим камеру
        const fov = camera.fov * (Math.PI / 180);
        let cameraZ = Math.abs(maxDim / 2 / Math.tan(fov / 2)) * 1.5;

        camera.position.set(cameraZ, cameraZ * 0.5, cameraZ);
        camera.lookAt(0, 0, 0);

        // Важно: обновляем цель контроллера, чтобы вращение было вокруг центра модели
        controls.target.set(0, 0, 0);
        controls.update();
    }
}
