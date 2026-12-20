<?php
/**
 * Plugin Name:       DAY Glass Carousel
 * Plugin URI:        https://github.com/daystudioab/day-glass-carousel
 * Description:       Diagonal WebGL-karusell med glaseffekt för Elementor. Bilder, video och textkort i olika storlekar.
 * Version:           1.3.0
 * Author:            DAY Studio AB
 * Author URI:        https://studioday.se
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Requires Plugins:  elementor
 * License:           GPL-2.0-or-later
 * Text Domain:       day-glass-carousel
 * Update URI:        https://github.com/daystudioab/day-glass-carousel
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'DGC_VERSION', '1.3.0' );
define( 'DGC_FILE', __FILE__ );
define( 'DGC_PATH', plugin_dir_path( __FILE__ ) );
define( 'DGC_URL', plugin_dir_url( __FILE__ ) );

require_once DGC_PATH . 'includes/class-dgc-updater.php';
\DAY_Glass_Carousel\Updater::init();

/**
 * Register assets. Elementor enqueues them only on pages that use the widget.
 */
function dgc_register_assets() {
	wp_register_script( 'day-glass-carousel', DGC_URL . 'assets/js/day-glass-carousel.js', array(), DGC_VERSION, true );
	wp_register_style( 'day-glass-carousel', DGC_URL . 'assets/css/day-glass-carousel.css', array(), DGC_VERSION );
}
add_action( 'init', 'dgc_register_assets' );

/**
 * Register the Elementor widget.
 *
 * @param \Elementor\Widgets_Manager $widgets_manager Elementor widgets manager.
 */
function dgc_register_widget( $widgets_manager ) {
	require_once DGC_PATH . 'includes/class-dgc-widget.php';
	$widgets_manager->register( new \DAY_Glass_Carousel\Widget() );
}
add_action( 'elementor/widgets/register', 'dgc_register_widget' );

/**
 * Notice when Elementor is missing.
 */
function dgc_missing_elementor_notice() {
	if ( did_action( 'elementor/loaded' ) || ! current_user_can( 'activate_plugins' ) ) {
		return;
	}
	echo '<div class="notice notice-warning"><p>';
	echo esc_html__( 'DAY Glass Carousel kräver Elementor för att fungera.', 'day-glass-carousel' );
	echo '</p></div>';
}
add_action( 'admin_notices', 'dgc_missing_elementor_notice' );
