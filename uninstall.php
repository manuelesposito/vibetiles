<?php
/**
 * Uninstall: the library faces fetched into uploads (fonts-on-demand.php) and
 * the published styles (the option) go with the plugin. The theme mod
 * `architrave_site_styles` is deliberately left: it belongs to the Architrave
 * theme, which can still read it, and it predates the plugin.
 *
 * @package Vibetiles
 */

defined( 'WP_UNINSTALL_PLUGIN' ) || exit;

function live_design_panel_uninstall_site( $fs_ok ) {
	delete_option( 'architrave_panel_site_styles' );
	delete_option( 'architrave_panel_style_versions' );
	delete_option( 'architrave_panel_starters_seeded' );
	delete_option( 'architrave_panel_preview_links' );
	delete_option( 'architrave_panel_reader_counts' );
	delete_option( 'architrave_panel_count_readers' );

	delete_option( 'architrave_panel_site_styles_stamp' );
	delete_option( 'architrave_panel_first_paint' );
	wp_clear_scheduled_hook( 'architrave_site_styles_purge' );

	global $wp_filesystem;
	$up  = wp_upload_dir( null, false );
	$dir = trailingslashit( $up['basedir'] ) . 'live-design-panel/fonts/';
	$own = live_design_panel_own_font_files();
	if ( $fs_ok && $wp_filesystem && $wp_filesystem->is_dir( $dir ) ) {

		foreach ( array_keys( (array) $wp_filesystem->dirlist( $dir, false ) ) as $name ) {
			if ( isset( $own[ preg_replace( '/\.part$/', '', (string) $name ) ] ) ) {
				$wp_filesystem->delete( $dir . $name );
			}
		}
		$wp_filesystem->rmdir( $dir );
		$wp_filesystem->rmdir( dirname( $dir ) );
	} elseif ( is_dir( $dir ) ) {

		foreach ( (array) scandir( $dir ) as $name ) {
			$base = preg_replace( '/\.part$/', '', (string) $name );
			if ( isset( $own[ $base ] ) && is_file( $dir . $name ) ) {
				wp_delete_file( $dir . $name );
			}
		}
		@rmdir( $dir ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged, WordPress.WP.AlternativeFunctions.file_system_operations_rmdir -- the WP_Filesystem could not start; an empty folder of the plugin's own
		@rmdir( dirname( $dir ) ); // phpcs:ignore WordPress.PHP.NoSilencedErrors.Discouraged, WordPress.WP.AlternativeFunctions.file_system_operations_rmdir -- only when nothing else is in it
	}
}

function live_design_panel_own_font_files() {
	$own  = array( 'fonts.css' => true, 'fonts.css.lock' => true );
	$list = json_decode( (string) file_get_contents( __DIR__ . '/font-files.json' ), true ); // phpcs:ignore WordPress.WP.AlternativeFunctions.file_get_contents_file_get_contents -- the plugin's own file
	foreach ( ( is_array( $list ) && isset( $list['faces'] ) && is_array( $list['faces'] ) ) ? $list['faces'] : array() as $face ) {
		if ( isset( $face['licence']['name'] ) ) {
			$own[ basename( (string) $face['licence']['name'] ) ] = true;
		}
		foreach ( isset( $face['files'] ) && is_array( $face['files'] ) ? $face['files'] : array() as $f ) {
			if ( isset( $f['name'] ) ) {
				$own[ basename( (string) $f['name'] ) ] = true;
			}
		}
	}
	return $own;
}

require_once ABSPATH . 'wp-admin/includes/file.php';
$live_design_fs_ok = (bool) WP_Filesystem();

if ( is_multisite() ) {
	foreach ( get_sites( array( 'fields' => 'ids', 'number' => 0 ) ) as $live_design_site ) {
		switch_to_blog( $live_design_site );
		live_design_panel_uninstall_site( $live_design_fs_ok );
		restore_current_blog();
	}
} else {
	live_design_panel_uninstall_site( $live_design_fs_ok );
}
delete_metadata( 'user', 0, 'live_design_panel_window', '', true );
