use bevy::prelude::*;

fn main() {
    App::new()
        .insert_resource(ClearColor(Color::srgb(0.075, 0.047, 0.165)))
        .add_plugins(DefaultPlugins)
        .add_systems(Startup, station)
        .run();
}

fn station(
    mut commands: Commands,
    mut meshes: ResMut<Assets<Mesh>>,
    mut materials: ResMut<Assets<StandardMaterial>>,
) {
    for (shape, position, color) in [
        (Cuboid::new(8.0, 0.2, 6.0), Vec3::new(0.0, -0.1, 0.0), Color::srgb(0.29, 0.27, 0.39)),
        (Cuboid::new(1.4, 2.5, 1.4), Vec3::new(-1.2, 1.25, 0.0), Color::srgb(0.14, 0.88, 0.82)),
        (Cuboid::new(1.4, 1.3, 1.4), Vec3::new(1.2, 0.65, 0.0), Color::srgb(0.95, 0.27, 0.52)),
    ] {
        commands.spawn((
            Mesh3d(meshes.add(shape)),
            MeshMaterial3d(materials.add(StandardMaterial {
                base_color: color,
                ..default()
            })),
            Transform::from_translation(position),
        ));
    }
    commands.spawn((
        PointLight::default(),
        Transform::from_xyz(1.0, 4.5, 3.0),
    ));
    commands.spawn((
        Camera3d::default(),
        Transform::from_xyz(-4.0, 4.5, 8.5).looking_at(Vec3::Y, Vec3::Y),
    ));
}
