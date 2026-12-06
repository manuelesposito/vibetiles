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

/**
 * What one site keeps: its options and the faces fetched into its uploads.
 */
function live_design_panel_uninstall_site( $fs_ok ) {
	delete_option( 'architrave_panel_site_styles' );
	delete_option( 'architrave_panel_style_versions' ); /* the kept versions of each published style (0.11.164) */
	delete_option( 'architrave_panel_starters_seeded' ); /* that the starter styles were given once (0.57.0) */
	delete_option( 'architrave_panel_preview_links' ); /* the preview links (0.11.173) */
	delete_option( 'architrave_panel_reader_counts' ); /* the reader numbers (0.11.175) */
	delete_option( 'architrave_panel_count_readers' );
	/* AND WHAT WAS LEFT BEHIND (2026-12-06, the wordpress.org review): the stamp every answer of
	   the site's styles carries, the first paint the server prints, and a purge still waiting. */
	delete_option( 'architrave_panel_site_styles_stamp' );
	delete_option( 'architrave_panel_first_paint' );
	wp_clear_scheduled_hook( 'architrave_site_styles_purge' );

	global $wp_filesystem;
	$up  = wp_upload_dir( null, false );
	$dir = trailingslashit( $up['basedir'] ) . 'live-design-panel/fonts/';
	$own = live_design_panel_own_font_files();
	if ( $fs_ok && $wp_filesystem && $wp_filesystem->is_dir( $dir ) ) {
		/* THE SAME LIST EITHER WAY (Codex, 2026-12-06): the folder was deleted whole, whatever else had been put in it */
		foreach ( array_keys( (array) $wp_filesystem->dirlist( $dir, false ) ) as $name ) {
			if ( isset( $own[ preg_replace( '/\.part$/', '', (string) $name ) ] ) ) {
				$wp_filesystem->delete( $dir . $name );
			}
		}
		$wp_filesystem->rmdir( $dir ); // only succeeds when nothing else is in it, which is the point
		$wp_filesystem->rmdir( dirname( $dir ) );
	} elseif ( is_dir( $dir ) ) {
		/* NO FILESYSTEM (a host that asks for FTP details, or one that did not connect): the fonts go
		   anyway. Only the plugin's own names are deleted, read from the list it fetches from (and the
		   folder is read literally, never through glob(), whose wildcards an uploads path could hold). */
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

/**
 * Every file name the font library can write into the fonts folder: each face's files and licence
 * (font-files.json), and the one stylesheet.
 *
 * @return array<string, true>
 */
function live_design_panel_own_font_files() {
	$own  = array( 'fonts.css' => true, 'fonts.css.lock' => true ); /* and the lock a font install holds (0.58.8) */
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
$live_design_fs_ok = (bool) WP_Filesystem(); /* false: no filesystem, or one that did not connect (the object may still be set) */

/* EVERY SITE OF A NETWORK (2026-10-01, the panel audit): only the main site was cleaned, and
   each other site kept its styles, versions, preview links, reader numbers and fonts. */
if ( is_multisite() ) {
	foreach ( get_sites( array( 'fields' => 'ids', 'number' => 0 ) ) as $live_design_site ) {
		switch_to_blog( $live_design_site );
		live_design_panel_uninstall_site( $live_design_fs_ok );
		restore_current_blog();
	}
} else {
	live_design_panel_uninstall_site( $live_design_fs_ok );
}
delete_metadata( 'user', 0, 'live_design_panel_window', '', true ); /* each owner's choice of window (0.11.152); user meta is the network's, once */
