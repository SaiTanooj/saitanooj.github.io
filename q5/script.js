// Global variables
let currentSchema = null;
let network = null;

// Tab navigation function
function showTab(tabName) {
    // Hide all tabs
    const tabs = document.querySelectorAll('.tab-content');
    tabs.forEach(tab => tab.classList.remove('active'));
    
    const tabButtons = document.querySelectorAll('.tab');
    tabButtons.forEach(button => button.classList.remove('active'));
    
    // Show selected tab
    document.getElementById(tabName).classList.add('active');
    event.target.classList.add('active');
    
    // Refresh diagram if switching to diagram tab
    if (tabName === 'diagram' && currentSchema) {
        setTimeout(() => refreshDiagram(), 100);
    }
}

// File upload handler
function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = function(e) {
        try {
            let content = e.target.result;
            
            // If it's XML, convert to JSON
            if (file.name.toLowerCase().endsWith('.xml')) {
                content = xmlToJson(content);
            }
            
            document.getElementById('schema-input').value = content;
        } catch (error) {
            alert('Error reading file: ' + error.message);
        }
    };
    reader.readAsText(file);
}

// Simple XML to JSON conversion
function xmlToJson(xml) {
    const parser = new DOMParser();
    const xmlDoc = parser.parseFromString(xml, "text/xml");
    
    // Convert XML to a basic JSON structure
    return JSON.stringify({
        tables: extractTablesFromXML(xmlDoc)
    }, null, 2);
}

// Extract tables from XML document
function extractTablesFromXML(xmlDoc) {
    const tables = {};
    const tableElements = xmlDoc.getElementsByTagName('table');
    
    for (let table of tableElements) {
        const tableName = table.getAttribute('name');
        const columns = [];
        const columnElements = table.getElementsByTagName('column');
        
        for (let column of columnElements) {
            columns.push({
                name: column.getAttribute('name'),
                type: column.getAttribute('type'),
                description: column.textContent || ''
            });
        }
        
        tables[tableName] = { columns, relationships: [] };
    }
    
    return tables;
}

// Load sample data
function loadSampleData() {
    const sampleSchema = {
        "tables": {
            "users": {
                "columns": [
                    {"name": "id", "type": "INT", "primaryKey": true, "description": "Unique user identifier"},
                    {"name": "username", "type": "VARCHAR(50)", "description": "User login name"},
                    {"name": "email", "type": "VARCHAR(255)", "description": "User email address"},
                    {"name": "created_at", "type": "TIMESTAMP", "description": "Account creation date"},
                    {"name": "status", "type": "ENUM('active','inactive')", "description": "User account status"}
                ],
                "relationships": [
                    {"column": "id", "references": "orders.user_id", "type": "one-to-many"},
                    {"column": "id", "references": "user_profiles.user_id", "type": "one-to-one"}
                ]
            },
            "orders": {
                "columns": [
                    {"name": "id", "type": "INT", "primaryKey": true, "description": "Unique order identifier"},
                    {"name": "user_id", "type": "INT", "foreignKey": true, "description": "Reference to user who placed the order"},
                    {"name": "total_amount", "type": "DECIMAL(10,2)", "description": "Total order amount"},
                    {"name": "order_date", "type": "TIMESTAMP", "description": "Date when order was placed"},
                    {"name": "status", "type": "ENUM('pending','shipped','delivered')", "description": "Order status"}
                ],
                "relationships": [
                    {"column": "user_id", "references": "users.id", "type": "many-to-one"},
                    {"column": "id", "references": "order_items.order_id", "type": "one-to-many"}
                ]
            },
            "order_items": {
                "columns": [
                    {"name": "id", "type": "INT", "primaryKey": true, "description": "Unique order item identifier"},
                    {"name": "order_id", "type": "INT", "foreignKey": true, "description": "Reference to parent order"},
                    {"name": "product_id", "type": "INT", "foreignKey": true, "description": "Reference to ordered product"},
                    {"name": "quantity", "type": "INT", "description": "Number of items ordered"},
                    {"name": "unit_price", "type": "DECIMAL(8,2)", "description": "Price per unit at time of order"}
                ],
                "relationships": [
                    {"column": "order_id", "references": "orders.id", "type": "many-to-one"},
                    {"column": "product_id", "references": "products.id", "type": "many-to-one"}
                ]
            },
            "products": {
                "columns": [
                    {"name": "id", "type": "INT", "primaryKey": true, "description": "Unique product identifier"},
                    {"name": "name", "type": "VARCHAR(255)", "description": "Product name"},
                    {"name": "price", "type": "DECIMAL(8,2)", "description": "Current product price"},
                    {"name": "category_id", "type": "INT", "foreignKey": true, "description": "Reference to product category"},
                    {"name": "stock_quantity", "type": "INT", "description": "Available inventory"}
                ],
                "relationships": [
                    {"column": "id", "references": "order_items.product_id", "type": "one-to-many"},
                    {"column": "category_id", "references": "categories.id", "type": "many-to-one"}
                ]
            },
            "categories": {
                "columns": [
                    {"name": "id", "type": "INT", "primaryKey": true, "description": "Unique category identifier"},
                    {"name": "name", "type": "VARCHAR(100)", "description": "Category name"},
                    {"name": "description", "type": "TEXT", "description": "Category description"}
                ],
                "relationships": [
                    {"column": "id", "references": "products.category_id", "type": "one-to-many"}
                ]
            },
            "user_profiles": {
                "columns": [
                    {"name": "id", "type": "INT", "primaryKey": true, "description": "Unique profile identifier"},
                    {"name": "user_id", "type": "INT", "foreignKey": true, "description": "Reference to user"},
                    {"name": "first_name", "type": "VARCHAR(50)", "description": "User's first name"},
                    {"name": "last_name", "type": "VARCHAR(50)", "description": "User's last name"},
                    {"name": "phone", "type": "VARCHAR(20)", "description": "Contact phone number"},
                    {"name": "address", "type": "TEXT", "description": "User's address"}
                ],
                "relationships": [
                    {"column": "user_id", "references": "users.id", "type": "one-to-one"}
                ]
            }
        }
    };
    
    document.getElementById('schema-input').value = JSON.stringify(sampleSchema, null, 2);
}

// Clear all data
function clearAll() {
    document.getElementById('schema-input').value = '';
    document.getElementById('dictionary-content').innerHTML = '<div class="alert alert-info">Please input your database schema and click "Generate Data Dictionary" to see the results here.</div>';
    document.getElementById('er-diagram').innerHTML = '';
    currentSchema = null;
    if (network) {
        network.destroy();
        network = null;
    }
}

// Main function to generate dictionary
function generateDictionary() {
    const input = document.getElementById('schema-input').value.trim();
    
    if (!input) {
        alert('Please provide database schema input');
        return;
    }
    
    try {
        currentSchema = JSON.parse(input);
        
        if (!currentSchema.tables) {
            throw new Error('Invalid schema format: "tables" property is required');
        }
        
        generateDataDictionary();
        generateERDiagram();
        
        // Show success message and switch to dictionary tab
        showTab('dictionary');
        const dictTab = document.querySelector('.tab[onclick="showTab(\'dictionary\')"]');
        dictTab.classList.add('active');
        
    } catch (error) {
        alert('Error parsing schema: ' + error.message);
    }
}

// Generate data dictionary HTML
function generateDataDictionary() {
    const tables = currentSchema.tables;
    let html = '<h3>📊 Database Schema Overview</h3>';
    
    // Summary
    html += `<div class="alert alert-success">
        <strong>Schema Summary:</strong> ${Object.keys(tables).length} tables found
    </div>`;
    
    // Generate table for each table in schema
    for (const [tableName, tableData] of Object.entries(tables)) {
        html += `<h4>📋 Table: ${tableName}</h4>`;
        html += '<table class="dictionary-table">';
        html += `
            <thead>
                <tr>
                    <th>Column Name</th>
                    <th>Data Type</th>
                    <th>Key Type</th>
                    <th>Nullable</th>
                    <th>Description</th>
                </tr>
            </thead>
            <tbody>
        `;
        
        if (tableData.columns) {
            tableData.columns.forEach(column => {
                let keyType = '';
                if (column.primaryKey) keyType = '🔑 Primary Key';
                else if (column.foreignKey) keyType = '🔗 Foreign Key';
                else keyType = '📝 Regular';
                
                const nullable = column.nullable !== false ? 'Yes' : 'No';
                
                html += `
                    <tr>
                        <td><strong>${column.name}</strong></td>
                        <td><code>${column.type}</code></td>
                        <td>${keyType}</td>
                        <td>${nullable}</td>
                        <td>${column.description || 'No description provided'}</td>
                    </tr>
                `;
            });
        }
        
        html += '</tbody></table>';
        
        // Show relationships
        if (tableData.relationships && tableData.relationships.length > 0) {
            html += '<h5>🔗 Relationships:</h5><ul>';
            tableData.relationships.forEach(rel => {
                html += `<li><strong>${rel.column}</strong> → <strong>${rel.references}</strong> (${rel.type})</li>`;
            });
            html += '</ul>';
        }
        
        html += '<br>';
    }
    
    document.getElementById('dictionary-content').innerHTML = html;
}

// Generate ER Diagram using Vis.js - FIXED VERSION
function generateERDiagram() {
    const container = document.getElementById('er-diagram');
    const tables = currentSchema.tables;
    
    // Clear the container first
    container.innerHTML = '';
    
    // Prepare nodes (tables) and edges (relationships)
    const nodes = [];
    const edges = [];
    let nodeId = 1;
    const tableToNodeId = {};
    
    // Create nodes for each table
    for (const [tableName, tableData] of Object.entries(tables)) {
        tableToNodeId[tableName] = nodeId;
        
        // Build simple text label instead of HTML
        let label = tableName + '\n';
        label += '─'.repeat(tableName.length) + '\n';
        
        if (tableData.columns) {
            tableData.columns.forEach(column => {
                let icon = '';
                if (column.primaryKey) {
                    icon = '🔑 ';
                } else if (column.foreignKey) {
                    icon = '🔗 ';
                } else {
                    icon = '• ';
                }
                
                label += icon + column.name + ': ' + column.type + '\n';
            });
        }
        
        nodes.push({
            id: nodeId,
            label: label,
            shape: 'box',
            font: { 
                face: 'Courier New',
                size: 12,
                align: 'left'
            },
            margin: 20,
            color: {
                border: '#343a40',
                background: '#ffffff',
                highlight: {
                    border: '#007bff',
                    background: '#e3f2fd'
                }
            },
            borderWidth: 2,
            shadow: {
                enabled: true,
                color: 'rgba(0,0,0,0.2)',
                size: 5,
                x: 2,
                y: 2
            }
        });
        
        nodeId++;
    }
    
    // Create edges for relationships
    for (const [tableName, tableData] of Object.entries(tables)) {
        if (tableData.relationships) {
            tableData.relationships.forEach(rel => {
                const [targetTable] = rel.references.split('.');
                
                if (tableToNodeId[targetTable]) {
                    let edgeColor = '#6c757d';
                    let edgeWidth = 2;
                    let arrows = { to: { enabled: true, scaleFactor: 1 } };
                    let dashes = false;
                    
                    // Style based on relationship type
                    if (rel.type === 'one-to-many') {
                        edgeColor = '#28a745';
                        arrows.to.type = 'arrow';
                    } else if (rel.type === 'many-to-one') {
                        edgeColor = '#dc3545';
                        arrows.to.type = 'arrow';
                    } else if (rel.type === 'one-to-one') {
                        edgeColor = '#007bff';
                        arrows.to.type = 'circle';
                        dashes = [5, 5];
                    } else if (rel.type === 'many-to-many') {
                        edgeColor = '#ffc107';
                        arrows.to.type = 'diamond';
                        edgeWidth = 3;
                    }
                    
                    edges.push({
                        from: tableToNodeId[tableName],
                        to: tableToNodeId[targetTable],
                        color: { color: edgeColor },
                        width: edgeWidth,
                        arrows: arrows,
                        label: rel.type,
                        font: { 
                            size: 10, 
                            color: edgeColor,
                            background: 'white',
                            strokeWidth: 1,
                            strokeColor: 'white'
                        },
                        smooth: { 
                            type: 'cubicBezier',
                            forceDirection: 'none',
                            roundness: 0.2
                        },
                        dashes: dashes
                    });
                }
            });
        }
    }
    
    // Create network with improved options
    const data = { 
        nodes: new vis.DataSet(nodes), 
        edges: new vis.DataSet(edges) 
    };
    
    const options = {
        layout: {
            improvedLayout: true,
            hierarchical: {
                enabled: false
            }
        },
        physics: {
            enabled: true,
            stabilization: { 
                iterations: 200,
                updateInterval: 25
            },
            barnesHut: {
                gravitationalConstant: -8000,
                centralGravity: 0.3,
                springLength: 120,
                springConstant: 0.04,
                damping: 0.09,
                avoidOverlap: 1
            }
        },
        interaction: {
            dragNodes: true,
            dragView: true,
            zoomView: true,
            selectConnectedEdges: false
        },
        nodes: {
            shape: 'box',
            margin: 20,
            widthConstraint: { 
                minimum: 200, 
                maximum: 350 
            },
            heightConstraint: {
                minimum: 100
            },
            font: {
                face: 'Courier New',
                size: 12,
                align: 'left'
            },
            borderWidth: 2,
            shadow: {
                enabled: true,
                color: 'rgba(0,0,0,0.2)',
                size: 5,
                x: 2,
                y: 2
            }
        },
        edges: {
            smooth: { 
                type: 'cubicBezier',
                forceDirection: 'none',
                roundness: 0.2
            },
            font: { 
                size: 10,
                strokeWidth: 1,
                strokeColor: 'white'
            },
            labelHighlightBold: false,
            selectionWidth: 3
        }
    };
    
    // Destroy existing network if it exists
    if (network) {
        network.destroy();
    }
    
    // Create new network
    network = new vis.Network(container, data, options);
    
    // Add event listeners
    network.on("click", function(params) {
        if (params.nodes.length > 0) {
            const nodeId = params.nodes[0];
            const tableName = Object.keys(tables)[nodeId - 1];
            console.log('Clicked on table:', tableName);
            
            // Optional: Show table details in console or alert
            const tableData = tables[tableName];
            if (tableData) {
                console.log('Table details:', tableData);
            }
        }
    });
    
    // Handle network stabilization
    network.on("stabilizationProgress", function(params) {
        const progress = Math.round((params.iterations / params.total) * 100);
        console.log('Layout progress:', progress + '%');
    });
    
    network.on("stabilizationIterationsDone", function() {
        console.log('ER Diagram layout complete');
        network.setOptions({ physics: false });
    });
}

// Refresh diagram
function refreshDiagram() {
    if (currentSchema) {
        generateERDiagram();
    }
}

// Export to PDF
function exportToPDF(type) {
    if (!currentSchema) {
        alert('Please generate the dictionary first');
        return;
    }
    
    const element = type === 'dictionary' ? 
        document.getElementById('dictionary-content') : 
        document.getElementById('er-diagram');
        
    const filename = type === 'dictionary' ? 'data-dictionary.pdf' : 'er-diagram.pdf';
    
    // Show loading
    const originalContent = element.innerHTML;
    element.innerHTML = '<div class="loading"><div class="spinner"></div><p>Generating PDF...</p></div>';
    
    html2canvas(element, {
        scale: 2,
        backgroundColor: '#ffffff',
        logging: false,
        useCORS: true,
        allowTaint: true
    }).then(canvas => {
        const { jsPDF } = window.jspdf;
        const pdf = new jsPDF('p', 'mm', 'a4');
        
        const imgData = canvas.toDataURL('image/png');
        const imgWidth = 210;
        const pageHeight = 295;
        const imgHeight = (canvas.height * imgWidth) / canvas.width;
        let heightLeft = imgHeight;
        
        let position = 0;
        
        // Add title
        pdf.setFontSize(20);
        pdf.text(type === 'dictionary' ? 'Database Data Dictionary' : 'Entity Relationship Diagram', 20, 20);
        position = 30;
        
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
        
        while (heightLeft >= 0) {
            position = heightLeft - imgHeight;
            pdf.addPage();
            pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
            heightLeft -= pageHeight;
        }
        
        pdf.save(filename);
        
        // Restore original content
        element.innerHTML = originalContent;
        
        // Regenerate network if it was the diagram
        if (type === 'diagram') {
            generateERDiagram();
        }
    }).catch(error => {
        console.error('Error generating PDF:', error);
        element.innerHTML = originalContent;
        alert('Error generating PDF. Please try again.');
        
        // Regenerate network if it was the diagram
        if (type === 'diagram') {
            generateERDiagram();
        }
    });
}

// Export to HTML
function exportToHTML(type) {
    if (!currentSchema) {
        alert('Please generate the dictionary first');
        return;
    }
    
    const element = type === 'dictionary' ? 
        document.getElementById('dictionary-content') : 
        document.getElementById('er-diagram');
        
    const filename = type === 'dictionary' ? 'data-dictionary.html' : 'er-diagram.html';
    
    let htmlContent = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${type === 'dictionary' ? 'Database Data Dictionary' : 'Entity Relationship Diagram'}</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 40px; background: #f8f9fa; }
        .container { background: white; padding: 30px; border-radius: 10px; box-shadow: 0 5px 15px rgba(0,0,0,0.1); }
        h1 { color: #343a40; border-bottom: 3px solid #007bff; padding-bottom: 10px; }
        table { width: 100%; border-collapse: collapse; margin: 20px 0; }
        th { background: #343a40; color: white; padding: 12px; text-align: left; }
        td { padding: 10px; border-bottom: 1px solid #dee2e6; }
        tr:nth-child(even) { background: #f8f9fa; }
        code { background: #e9ecef; padding: 2px 6px; border-radius: 3px; }
        .generated-info { color: #6c757d; font-size: 14px; margin-top: 30px; border-top: 1px solid #dee2e6; padding-top: 20px; }
    </style>
</head>
<body>
    <div class="container">
        <h1>${type === 'dictionary' ? '📚 Database Data Dictionary' : '🔗 Entity Relationship Diagram'}</h1>
        ${element.innerHTML}
        <div class="generated-info">
            Generated on ${new Date().toLocaleString()} using Database Data Dictionary Tool
        </div>
    </div>
</body>
</html>`;
    
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// Initialize the app
document.addEventListener('DOMContentLoaded', function() {
    console.log('Database Data Dictionary Tool initialized');
    
    // Add any additional initialization here
    const schemaInput = document.getElementById('schema-input');
    if (schemaInput) {
        schemaInput.addEventListener('input', function() {
            // Auto-save to localStorage (optional)
            localStorage.setItem('dictionaryToolSchema', this.value);
        });
        
        // Load from localStorage if exists
        const savedSchema = localStorage.getItem('dictionaryToolSchema');
        if (savedSchema) {
            schemaInput.value = savedSchema;
        }
    }
});