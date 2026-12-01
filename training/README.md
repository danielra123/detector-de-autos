# Entrenamiento del reconocedor de autos de Colombia

El detector COCO actual reconoce una categoría amplia como «automóvil». No se debe presentar esa predicción como marca o modelo. Este flujo prepara un clasificador visual específico para generaciones de vehículos comercializados en Colombia.

## Fotos necesarias

Organiza imágenes propias o con licencia de uso en estas carpetas:

```text
training/data/
  train/
    SUZUKI__SWIFT__GEN4/
      foto-001.jpg
    SUZUKI__VITARA__GEN3/
      foto-001.jpg
  validation/
    SUZUKI__SWIFT__GEN4/
      foto-101.jpg
```

Cada clase debe identificar marca, modelo y generación. Incluye varios vehículos, colores, ángulos, distancias, fondos y condiciones de luz; separa en validación fotos de vehículos que no aparezcan en entrenamiento. Para una primera prueba, procura al menos 30 fotos variadas por clase; más imágenes reales mejoran la cobertura.

## Entrenar

```bash
python training/train_model.py
```

TensorFlow usará MobileNetV2 preentrenada si puede descargar sus pesos iniciales. En este equipo Python tiene TensorFlow CPU y no hay GPU; entrenar más que unas pocas clases puede tardar. El script guarda pesos y nombres de clase en `training/output/`.

No se incluyeron imágenes ni pesos en el proyecto, así que no se ha entrenado un modelo todavía. No uses fotos tomadas de catálogos o sitios de venta sin permiso de reutilización.
