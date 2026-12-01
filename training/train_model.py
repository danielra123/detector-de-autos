"""Train a first-pass classifier for Colombian vehicle model generations."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

import tensorflow as tf


ROOT = Path(__file__).resolve().parent
DATA = ROOT / "data"
OUTPUT = ROOT / "output"


def count_images(folder: Path) -> dict[str, int]:
    extensions = {".jpg", ".jpeg", ".png", ".webp"}
    return {
        class_dir.name: sum(1 for item in class_dir.iterdir() if item.suffix.lower() in extensions)
        for class_dir in folder.iterdir()
        if class_dir.is_dir()
    }


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--weights", choices=["imagenet", "none"], default="imagenet")
    parser.add_argument("--epochs", type=int, default=15)
    parser.add_argument("--batch-size", type=int, default=8)
    parser.add_argument("--image-size", type=int, default=224)
    args = parser.parse_args()

    train_dir = DATA / "train"
    validation_dir = DATA / "validation"
    if not train_dir.is_dir() or not validation_dir.is_dir():
        raise SystemExit(
            "Faltan fotos etiquetadas. Crea training/data/train y training/data/validation, "
            "con una carpeta por marca, modelo y generación."
        )

    train_counts = count_images(train_dir)
    validation_counts = count_images(validation_dir)
    if len(train_counts) < 2:
        raise SystemExit("Se necesitan al menos dos clases de vehículo para entrenar un clasificador.")
    if set(train_counts) != set(validation_counts):
        raise SystemExit("Las carpetas train y validation deben tener exactamente las mismas clases.")
    too_small = [name for name, count in train_counts.items() if count < 30]
    if too_small:
        raise SystemExit("Se requieren al menos 30 fotos de entrenamiento por clase. Faltan: " + ", ".join(too_small))
    missing_validation = [name for name, count in validation_counts.items() if count < 5]
    if missing_validation:
        raise SystemExit("Se requieren al menos 5 fotos de validación por clase. Faltan: " + ", ".join(missing_validation))

    size = (args.image_size, args.image_size)
    train_ds = tf.keras.utils.image_dataset_from_directory(
        train_dir, image_size=size, batch_size=args.batch_size, label_mode="int", shuffle=True,
    )
    validation_ds = tf.keras.utils.image_dataset_from_directory(
        validation_dir, image_size=size, batch_size=args.batch_size, label_mode="int", shuffle=False,
    )
    class_names = train_ds.class_names
    if class_names != validation_ds.class_names:
        raise SystemExit("Las clases se deben ordenar igual en train y validation.")

    autotune = tf.data.AUTOTUNE
    train_ds = train_ds.prefetch(autotune)
    validation_ds = validation_ds.prefetch(autotune)

    augmentation = tf.keras.Sequential([
        tf.keras.layers.RandomFlip("horizontal"),
        tf.keras.layers.RandomRotation(0.04),
        tf.keras.layers.RandomZoom(0.12),
        tf.keras.layers.RandomContrast(0.12),
    ], name="photo_augmentation")

    base = tf.keras.applications.MobileNetV2(
        input_shape=(*size, 3), include_top=False, weights=args.weights,
    )
    base.trainable = False

    inputs = tf.keras.Input(shape=(*size, 3), name="image")
    x = augmentation(inputs)
    x = tf.keras.applications.mobilenet_v2.preprocess_input(x)
    x = base(x, training=False)
    x = tf.keras.layers.GlobalAveragePooling2D()(x)
    x = tf.keras.layers.Dropout(0.25)(x)
    outputs = tf.keras.layers.Dense(len(class_names), activation="softmax", name="vehicle_class")(x)
    model = tf.keras.Model(inputs, outputs, name="colombia_vehicle_classifier")
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )

    OUTPUT.mkdir(parents=True, exist_ok=True)
    callbacks = [
        tf.keras.callbacks.EarlyStopping(monitor="val_accuracy", patience=4, restore_best_weights=True),
        tf.keras.callbacks.ModelCheckpoint(OUTPUT / "best_vehicle_classifier.keras", monitor="val_accuracy", save_best_only=True),
    ]
    history = model.fit(train_ds, validation_data=validation_ds, epochs=args.epochs, callbacks=callbacks)
    model.save(OUTPUT / "vehicle_classifier.keras")
    (OUTPUT / "labels.json").write_text(json.dumps(class_names, ensure_ascii=False, indent=2), encoding="utf-8")
    metrics = {
        "classes": len(class_names),
        "train_images_per_class": train_counts,
        "validation_images_per_class": validation_counts,
        "final_train_accuracy": float(history.history["accuracy"][-1]),
        "final_validation_accuracy": float(history.history["val_accuracy"][-1]),
    }
    (OUTPUT / "metrics.json").write_text(json.dumps(metrics, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Modelo guardado en {OUTPUT}")
    print(json.dumps(metrics, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
