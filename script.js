
        // Clase para nodos del árbol
        class Nodo {
            constructor(valor) {
                this.valor = valor;
                this.izq = null;
                this.der = null;
                this.id = null;
                this.order = null;
                this.visited = false;
                this.x = 0;
                this.y = 0;
                this.type = this.determineType(valor);
                this.depth = 0;
            }
            
            determineType(valor) {
                if (['+', '−', '·'].includes(valor)) return 'operator';
                if (valor === '^') return 'exponent';
                if (/^[a-zA-Z]$/.test(valor)) return 'variable';
                if (/^\d+$/.test(valor)) return 'constant';
                return 'operator';
            }
        }
        
        // Variables globales
        let zoomLevel = 1;
        let animationSpeed = 800;
        let currentNode = null;
        let traversalPath = [];
        let traversalIndex = 0;
        let traversalInterval = null;
        
        // Parser de polinomios mejorado
        function parsePolynomial(exprStr) {
            exprStr = exprStr.replace(/−/g, '-').replace(/\^/g, '**').replace(/\s+/g, '');
            const tokens = exprStr.split(/(?=[+-])/);
            
            const terms = [];
            for (const token of tokens) {
                if (token.startsWith('+')) {
                    terms.push([token.substring(1), '+']);
                } else if (token.startsWith('-')) {
                    terms.push([token.substring(1), '-']);
                } else {
                    terms.push([token, '+']);
                }
            }
            return terms;
        }
        
        // Construir subárbol para un término
        function buildSubtree(term) {
            // Caso exponente: x^2
            if (term.includes('**')) {
                const [base, exp] = term.split('**');
                const baseNode = buildSubtree(base);
                const expNode = buildSubtree(exp);
                const node = new Nodo('^');
                node.izq = baseNode;
                node.der = expNode;
                return node;
            }
            
            // Caso coeficiente y variable: 4x
            if (/(\d+)([a-zA-Z])/.test(term)) {
                const match = term.match(/(\d+)([a-zA-Z])/);
                const coef = match[1];
                const variable = match[2];
                
                const multNode = new Nodo('·');
                multNode.izq = new Nodo(coef);
                multNode.der = buildSubtree(variable);
                return multNode;
            }
            
            // Caso multiplicación explícita: 4*x
            if (term.includes('*')) {
                const parts = term.split('*');
                const multNode = new Nodo('·');
                multNode.izq = new Nodo(parts[0]);
                multNode.der = new Nodo(parts[1]);
                return multNode;
            }
            
            // Caso simple: variable o constante
            return new Nodo(term);
        }
        
        // Construir árbol completo
        function buildTree(terms) {
            if (!terms.length) return null;
            
            let root = buildSubtree(terms[0][0]);
            
            for (let i = 1; i < terms.length; i++) {
                const [term, sign] = terms[i];
                const operator = sign === '+' ? '+' : '−';
                
                const newRoot = new Nodo(operator);
                newRoot.izq = root;
                newRoot.der = buildSubtree(term);
                root = newRoot;
            }
            
            return root;
        }
        
        // Función para recorrer el árbol y asignar orden de visita
        function traverse(node, type = 'inorden', order = 0) {
            if (!node) return order;
            
            // Preorden: visita la raíz antes de los hijos
            if (type === 'preorden') {
                node.order = order++;
                traversalPath.push(node);
            }
            
            // Recorre el hijo izquierdo
            order = traverse(node.izq, type, order);
            
            // Inorden: visita la raíz entre los hijos
            if (type === 'inorden') {
                node.order = order++;
                traversalPath.push(node);
            }
            
            // Recorre el hijo derecho
            order = traverse(node.der, type, order);
            
            // Postorden: visita la raíz después de los hijos
            if (type === 'postorden') {
                node.order = order++;
                traversalPath.push(node);
            }
            
            return order;
        }
        
        // Función para obtener recorrido como texto
        function getTraversalText(node, type) {
            if (!node) return '';
            
            if (type === 'inorden') {
                if (node.izq || node.der) {
                    return `(${getTraversalText(node.izq, type)} ${node.valor} ${getTraversalText(node.der, type)})`;
                }
                return node.valor;
            } 
            else if (type === 'preorden') {
                return `${node.valor} ${getTraversalText(node.izq, type)}${getTraversalText(node.der, type)}`;
            } 
            else if (type === 'postorden') {
                return `${getTraversalText(node.izq, type)}${getTraversalText(node.der, type)} ${node.valor}`;
            }
            
            return '';
        }
        
        // Calcular posiciones de los nodos para visualización
        function calculateNodePositions(node, x, y, level, positions) {
            if (!node) return;
            
            node.x = x;
            node.y = y;
            node.depth = level;
            positions.push({x, y});
            
            // Espaciado horizontal basado en el nivel
            const horizontalSpacing = 300 / Math.pow(1.8, level);
            
            if (node.izq) {
                calculateNodePositions(node.izq, x - horizontalSpacing, y + 100, level + 1, positions);
            }
            
            if (node.der) {
                calculateNodePositions(node.der, x + horizontalSpacing, y + 100, level + 1, positions);
            }
        }
        
        // Dibujar el árbol en el contenedor
        function drawTree(root, containerId) {
            const container = document.getElementById(containerId);
            container.innerHTML = '';
            
            if (!root) {
                container.innerHTML = `
                    <div class="no-tree">
                        <i class="fas fa-tree"></i>
                        <h3>Ingresa un polinomio para generar el árbol</h3>
                        <p>Usa el panel lateral para ingresar tu expresión polinómica o selecciona un ejemplo rápido</p>
                    </div>
                `;
                return;
            }
            
            const positions = [];
            calculateNodePositions(root, 0, 50, 1, positions);
            
            // Ajustar coordenadas para que todas sean positivas
            const minX = Math.min(...positions.map(p => p.x));
            const minY = Math.min(...positions.map(p => p.y));
            
            positions.forEach(p => {
                p.x -= minX - 50;
                p.y -= minY - 50;
            });
            
            // Crear elementos SVG para las líneas
            const svgNS = "http://www.w3.org/2000/svg";
            const svg = document.createElementNS(svgNS, "svg");
            svg.setAttribute("width", "100%");
            svg.setAttribute("height", "100%");
            svg.style.position = "absolute";
            svg.style.top = "0";
            svg.style.left = "0";
            svg.style.transform = `scale(${zoomLevel})`;
            svg.style.transformOrigin = "center";
            container.appendChild(svg);
            
            // Dibujar líneas primero (para que estén detrás de los nodos)
            drawLines(root, svg, minX, minY);
            
            // Dibujar nodos
            drawNode(root, container, minX, minY);
        }
        
        // Función recursiva para dibujar líneas
        function drawLines(node, svg, minX, minY) {
            if (!node) return;
            
            if (node.izq) {
                const x1 = node.x - minX + 50;
                const y1 = node.y - minY + 50;
                const x2 = node.izq.x - minX + 50;
                const y2 = node.izq.y - minY + 50;
                
                const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
                line.setAttribute("x1", x1);
                line.setAttribute("y1", y1);
                line.setAttribute("x2", x2);
                line.setAttribute("y2", y2);
                line.setAttribute("stroke", "#95a5a6");
                line.setAttribute("stroke-width", "3");
                line.setAttribute("stroke-linecap", "round");
                svg.appendChild(line);
                
                drawLines(node.izq, svg, minX, minY);
            }
            
            if (node.der) {
                const x1 = node.x - minX + 50;
                const y1 = node.y - minY + 50;
                const x2 = node.der.x - minX + 50;
                const y2 = node.der.y - minY + 50;
                
                const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
                line.setAttribute("x1", x1);
                line.setAttribute("y1", y1);
                line.setAttribute("x2", x2);
                line.setAttribute("y2", y2);
                line.setAttribute("stroke", "#95a5a6");
                line.setAttribute("stroke-width", "3");
                line.setAttribute("stroke-linecap", "round");
                svg.appendChild(line);
                
                drawLines(node.der, svg, minX, minY);
            }
        }
        
        // Función recursiva para dibujar nodos
        function drawNode(node, container, minX, minY) {
            if (!node) return;
            
            const nodeElement = document.createElement("div");
            nodeElement.className = `node ${node.type}`;
            nodeElement.textContent = node.valor;
            nodeElement.style.left = `${node.x - minX}px`;
            nodeElement.style.top = `${node.y - minY}px`;
            nodeElement.style.transition = `all ${animationSpeed}ms ease`;
            nodeElement.dataset.depth = node.depth;
            
            if (node.order !== null) {
                const orderBadge = document.createElement("div");
                orderBadge.className = "order";
                orderBadge.textContent = node.order;
                nodeElement.appendChild(orderBadge);
            }
            
            // Agregar tooltip
            nodeElement.title = `Nivel: ${node.depth}${node.order !== null ? ` | Orden: ${node.order}` : ''}`;
            
            container.appendChild(nodeElement);
            
            if (node.izq) drawNode(node.izq, container, minX, minY);
            if (node.der) drawNode(node.der, container, minX, minY);
        }
        
        // Animar el recorrido
        function animateTraversal() {
            clearInterval(traversalInterval);
            
            // Resetear todos los nodos
            document.querySelectorAll('.node').forEach(node => {
                node.classList.remove('visited');
            });
            
            if (traversalPath.length === 0) return;
            
            traversalIndex = 0;
            traversalInterval = setInterval(() => {
                if (traversalIndex > 0) {
                    traversalPath[traversalIndex - 1].classList.remove('visited');
                }
                
                if (traversalIndex < traversalPath.length) {
                    const currentNode = traversalPath[traversalIndex];
                    currentNode.classList.add('visited');
                    traversalIndex++;
                } else {
                    clearInterval(traversalInterval);
                }
            }, animationSpeed);
        }
        
        // Función principal para generar el árbol
        function generateTree() {
            const polynomialInput = document.getElementById('polynomial').value;
            const traversalType = document.getElementById('traversal').value;
            
            try {
                // Parsear el polinomio
                const terms = parsePolynomial(polynomialInput);
                
                // Construir el árbol
                const root = buildTree(terms);
                
                // Resetear animación
                traversalPath = [];
                
                // Realizar recorrido
                traverse(root, traversalType);
                
                // Actualizar recorridos de texto
                document.getElementById('inorden-text').textContent = getTraversalText(root, 'inorden');
                document.getElementById('preorden-text').textContent = getTraversalText(root, 'preorden');
                document.getElementById('postorden-text').textContent = getTraversalText(root, 'postorden');
                
                // Dibujar el árbol
                drawTree(root, 'tree');
                
                // Iniciar animación
                setTimeout(animateTraversal, 500);
                
            } catch (error) {
                alert(`Error: ${error.message}`);
                console.error(error);
            }
        }
        
        // Inicialización
        document.addEventListener('DOMContentLoaded', function() {
            // Generar árbol inicial
            generateTree();
            
            // Configurar evento del botón
            document.getElementById('generate-btn').addEventListener('click', generateTree);
            
            // Permitir usar Enter en el campo de texto
            document.getElementById('polynomial').addEventListener('keyup', function(e) {
                if (e.key === 'Enter') {
                    generateTree();
                }
            });
            
            // Ejemplos rápidos
            document.getElementById('examples').addEventListener('change', function(e) {
                if (e.target.value) {
                    document.getElementById('polynomial').value = e.target.value;
                    generateTree();
                }
            });
            
            // Controles de zoom
            document.getElementById('zoom-in').addEventListener('click', function() {
                if (zoomLevel < 2) {
                    zoomLevel += 0.1;
                    document.querySelector('.tree svg').style.transform = `scale(${zoomLevel})`;
                }
            });
            
            document.getElementById('zoom-out').addEventListener('click', function() {
                if (zoomLevel > 0.5) {
                    zoomLevel -= 0.1;
                    document.querySelector('.tree svg').style.transform = `scale(${zoomLevel})`;
                }
            });
            
            document.getElementById('reset-view').addEventListener('click', function() {
                zoomLevel = 1;
                document.querySelector('.tree svg').style.transform = `scale(${zoomLevel})`;
            });
            
            // Controles de velocidad
            const speedButtons = document.querySelectorAll('.anim-btn');
            speedButtons.forEach(btn => {
                btn.addEventListener('click', function() {
                    speedButtons.forEach(b => b.classList.remove('active'));
                    this.classList.add('active');
                    
                    if (this.id === 'anim-slow') animationSpeed = 1500;
                    else if (this.id === 'anim-normal') animationSpeed = 800;
                    else if (this.id === 'anim-fast') animationSpeed = 300;
                    
                    if (traversalPath.length > 0) {
                        animateTraversal();
                    }
                });
            });
        });